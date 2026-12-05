from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cart.models import Cart

from .models import Order, OrderItem
from .serializers import OrderSerializer

SHIPPING_FLAT = 50000


class OrderCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        items = list(cart.items.select_related("edition", "edition__book"))
        if not items:
            return Response(
                {"error": {"code": "empty_cart", "message": "سبد خالی است."}},
                status=400,
            )
        with transaction.atomic():
            subtotal = 0
            has_print = False
            for it in items:
                ed = it.edition
                if ed.format == "print":
                    has_print = True
                    if ed.stock < it.qty:
                        return Response(
                            {"error": {"code": "out_of_stock", "message": "موجودی کافی نیست."}},
                            status=409,
                        )
                subtotal += int(ed.price) * it.qty
            shipping = SHIPPING_FLAT if has_print else 0
            order = Order.objects.create(
                user=request.user,
                subtotal=subtotal,
                shipping=shipping,
                total=subtotal + shipping,
            )
            for it in items:
                ed = it.edition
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
                    ed.save()
            cart.items.all().delete()
        return Response(OrderSerializer(order).data, status=201)


class OrderListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        orders = request.user.orders.order_by("-created_at")
        return Response(OrderSerializer(orders, many=True).data)


class OrderDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, code):
        order = get_object_or_404(Order, code=code, user=request.user)
        return Response(OrderSerializer(order).data)
