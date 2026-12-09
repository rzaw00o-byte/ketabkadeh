from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiParameter, extend_schema, inline_serializer
from rest_framework import permissions, serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cart.models import Cart
from apps.cart.pricing import SHIPPING_FLAT, max_quantity
from apps.catalog.models import Edition

from .models import Order, OrderItem
from .serializers import OrderCreateSerializer, OrderSerializer
from .services import cancel_locked_order

# --- OpenAPI documentation ---

CSRF_HEADER = OpenApiParameter(
    name="X-CSRFToken",
    type=str,
    location=OpenApiParameter.HEADER,
    required=True,
    description="CSRF token obtained from the CSRF endpoint.",
)

ORDER_CODE_PARAMETER = OpenApiParameter(
    name="code",
    type=str,
    location=OpenApiParameter.PATH,
    required=True,
    description="کد اختصاصی سفارش.",
)

ORDER_ERROR_RESPONSE = inline_serializer(
    name="OrderErrorResponse",
    fields={
        "error": inline_serializer(
            name="OrderErrorDetail",
            fields={
                "code": serializers.CharField(),
                "message": serializers.CharField(),
                "fields": serializers.DictField(required=False),
            },
        ),
    },
)


# --- Order endpoints ---


class OrderCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        tags=["Orders"],
        summary="ایجاد سفارش جدید",
        description=(
            "ایجاد سفارش از اقلام سبد خرید، بررسی موجودی، "
            "ثبت قیمت هنگام خرید، محاسبه هزینه ارسال "
            "و کاهش موجودی نسخه‌های چاپی."
        ),
        parameters=[CSRF_HEADER],
        request=OrderCreateSerializer,
        responses={
            201: OrderSerializer,
            400: ORDER_ERROR_RESPONSE,
            409: ORDER_ERROR_RESPONSE,
            503: ORDER_ERROR_RESPONSE,
        },
    )
    @transaction.atomic
    def post(self, request):
        if not getattr(settings, "PAYMENT_SANDBOX_ENABLED", False):
            return Response(
                {
                    "error": {
                        "code": "payment_unavailable",
                        "message": "درگاه پرداخت در دسترس نیست.",
                    }
                },
                status=503,
            )

        payload = OrderCreateSerializer(data=request.data)
        payload.is_valid(raise_exception=True)

        cart, _ = Cart.objects.get_or_create(user=request.user)
        cart = Cart.objects.select_for_update().get(pk=cart.pk)

        items = list(cart.items.order_by("edition_id"))

        if not items:
            return Response(
                {"error": {"code": "empty_cart", "message": "سبد خالی است."}},
                status=400,
            )

        # Lock editions consistently so concurrent orders cannot oversell stock.
        editions = {
            ed.pk: ed
            for ed in Edition.objects.filter(pk__in=[it.edition_id for it in items])
            .select_related("book")
            .order_by("pk")
            .select_for_update(of=("self",))
        }

        subtotal = 0
        has_print = False

        for it in items:
            ed = editions[it.edition_id]

            if it.qty < 1 or it.qty > max_quantity(ed):
                return Response(
                    {
                        "error": {
                            "code": "out_of_stock",
                            "message": "موجودی کافی نیست یا نسخه قابل خرید نیست.",
                        }
                    },
                    status=409,
                )

            has_print = has_print or ed.format == "print"
            subtotal += int(ed.price) * it.qty

        address = payload.validated_data["address"] if has_print else ""

        if has_print and len(address) < 10:
            return Response(
                {
                    "error": {
                        "code": "address_required",
                        "message": "آدرس کامل ارسال را وارد کنید (حداقل ۱۰ نویسه).",
                    }
                },
                status=400,
            )

        shipping = SHIPPING_FLAT if has_print else 0

        order = Order.objects.create(
            user=request.user,
            address=address,
            subtotal=subtotal,
            shipping=shipping,
            total=subtotal + shipping,
        )

        for it in items:
            ed = editions[it.edition_id]

            OrderItem.objects.create(
                order=order,
                edition=ed,
                title=ed.book.title,
                format=ed.format,
                unit_price=ed.price,
                qty=it.qty,
            )

            if ed.format == "print":
                ed.stock -= it.qty
                ed.save(update_fields=["stock"])

        cart.items.all().delete()

        return Response(OrderSerializer(order).data, status=201)


class OrderListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        tags=["Orders"],
        summary="دریافت فهرست سفارش‌ها",
        description=("نمایش سفارش‌های متعلق به کاربر احراز هویت‌شده به ترتیب جدیدترین سفارش."),
        responses={200: OrderSerializer(many=True)},
    )
    def get(self, request):
        orders = request.user.orders.order_by("-created_at")
        return Response(OrderSerializer(orders, many=True).data)


class OrderDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        tags=["Orders"],
        summary="دریافت جزئیات سفارش",
        description=("نمایش اطلاعات یک سفارش با استفاده از کد سفارش، صرفاً برای مالک آن."),
        parameters=[ORDER_CODE_PARAMETER],
        responses={
            200: OrderSerializer,
            404: ORDER_ERROR_RESPONSE,
        },
    )
    def get(self, request, code):
        order = get_object_or_404(
            Order,
            code=code,
            user=request.user,
        )

        return Response(OrderSerializer(order).data)


class OrderCancelView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        tags=["Orders"],
        summary="لغو سفارش",
        description=(
            "لغو سفارش متعلق به کاربر در صورت مجاز بودن وضعیت آن. سفارش پرداخت‌شده قابل لغو نیست."
        ),
        parameters=[CSRF_HEADER, ORDER_CODE_PARAMETER],
        request=None,
        responses={
            200: OrderSerializer,
            404: ORDER_ERROR_RESPONSE,
            409: ORDER_ERROR_RESPONSE,
        },
    )
    @transaction.atomic
    def post(self, request, code):
        order = get_object_or_404(
            Order.objects.select_for_update(),
            code=code,
            user=request.user,
        )

        if order.status == "paid":
            return Response(
                {"error": {"code": "already_paid", "message": "سفارش پرداخت‌شده قابل لغو نیست."}},
                status=409,
            )

        cancel_locked_order(order)

        return Response(OrderSerializer(order).data)
