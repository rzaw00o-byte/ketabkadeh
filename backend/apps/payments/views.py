from datetime import timedelta
from urllib.parse import urlparse

from django.conf import settings
from django.db import transaction
from django.http import HttpResponse
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.html import escape
from minio import Minio
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.orders.models import Order
from apps.orders.serializers import OrderSerializer
from apps.orders.services import cancel_locked_order

from .models import DownloadGrant, Payment


def error(code, message, status):
    return Response({"error": {"code": code, "message": message}}, status=status)


def sandbox_disabled():
    if not getattr(settings, "PAYMENT_SANDBOX_ENABLED", False):
        return error("sandbox_disabled", "درگاه آزمایشی در این محیط غیرفعال است.", 403)
    return None


def _presigned(object_name):
    public = urlparse(settings.MINIO_PUBLIC_URL)
    client = Minio(
        public.netloc,
        access_key=settings.AWS_ACCESS_KEY_ID,
        secret_key=settings.AWS_SECRET_ACCESS_KEY,
        secure=public.scheme == "https",
        region="us-east-1",
    )
    return client.presigned_get_object(
        settings.AWS_STORAGE_BUCKET_NAME, object_name, expires=timedelta(minutes=5)
    )


class InitiateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        if (blocked := sandbox_disabled()) is not None:
            return blocked
        order = get_object_or_404(
            Order.objects.select_for_update(), code=request.data.get("order"), user=request.user
        )
        if order.status != "pending":
            return error("order_closed", "این سفارش دیگر قابل پرداخت نیست.", 409)
        if order.items.filter(format="print").exists() and len(order.address.strip()) < 10:
            return error(
                "address_required", "سفارش قدیمی بدون آدرس است؛ آن را لغو و دوباره ثبت کنید.", 409
            )
        payment, _ = Payment.objects.get_or_create(order=order, defaults={"amount": order.total})
        if payment.amount != order.total or payment.status == "ok":
            return error("payment_mismatch", "اطلاعات پرداخت معتبر نیست.", 409)
        if payment.status == "nok":
            # Old pending orders may have a failed payment from the previous implementation.
            payment.status = "pending"
            payment.save(update_fields=["status"])
        return Response(
            {
                "authority": payment.authority,
                "sandbox_url": f"/api/v1/sandbox/pay/{payment.authority}/",
            }
        )


class SandboxView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, authority):
        if (blocked := sandbox_disabled()) is not None:
            return blocked
        payment = get_object_or_404(Payment, authority=authority, order__user=request.user)
        if payment.order.status != "pending":
            return error("order_closed", "این سفارش دیگر قابل پرداخت نیست.", 409)
        csrf = escape(get_token(request))
        authority = escape(authority)
        forms = ""
        for value, label in (("ok", "پرداخت موفق"), ("nok", "پرداخت ناموفق")):
            forms += (
                '<form method="post" action="/api/v1/payments/verify/">'
                f'<input type="hidden" name="csrfmiddlewaretoken" value="{csrf}">'
                f'<input type="hidden" name="authority" value="{authority}">'
                f'<input type="hidden" name="status" value="{value}">'
                f"<button>{label}</button></form>"
            )
        return HttpResponse(
            '<html lang="fa" dir="rtl"><body><h2>درگاه آزمایشی کتابکده</h2>'
            + forms
            + "</body></html>"
        )


class VerifyView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        if (blocked := sandbox_disabled()) is not None:
            return blocked
        result = request.data.get("status")
        if result not in ("ok", "nok"):
            return error("invalid_status", "نتیجه پرداخت معتبر نیست.", 400)
        # Always lock order before payment (same order as cancellation/initiation).
        candidate = get_object_or_404(
            Payment, authority=request.data.get("authority"), order__user=request.user
        )
        order = Order.objects.select_for_update().get(pk=candidate.order_id)
        payment = Payment.objects.select_for_update().get(pk=candidate.pk)
        if order.status == "paid" and payment.status == "ok":
            return Response(OrderSerializer(order).data)
        if order.status == "cancelled":
            if result == "nok":
                return Response(OrderSerializer(order).data)
            return error("order_closed", "سفارش لغو شده است.", 409)
        if (
            order.status != "pending"
            or payment.status != "pending"
            or payment.amount != order.total
        ):
            return error("payment_mismatch", "اطلاعات پرداخت معتبر نیست.", 409)
        if result == "nok":
            cancel_locked_order(order)
        else:
            if order.items.filter(format="print").exists() and len(order.address.strip()) < 10:
                return error("address_required", "آدرس ارسال ثبت نشده است.", 409)
            payment.status = "ok"
            payment.save(update_fields=["status"])
            order.status = "paid"
            order.save(update_fields=["status"])
            for item in order.items.filter(format="ebook"):
                DownloadGrant.objects.get_or_create(
                    order=order,
                    edition=item.edition,
                    defaults={"expires_at": timezone.now() + timedelta(days=7)},
                )
        return Response(OrderSerializer(order).data)


class DownloadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def get(self, request, token):
        grant = get_object_or_404(
            DownloadGrant.objects.select_for_update(of=("self",)).select_related("edition"),
            token=token,
            order__user=request.user,
            order__status="paid",
        )
        if grant.expires_at <= timezone.now() or grant.used >= grant.max_downloads:
            return error("grant_expired", "مجوز دانلود منقضی یا تمام شده.", 410)
        if not grant.edition.file_key:
            return error("file_missing", "فایل کتاب در دسترس نیست.", 404)
        url = _presigned(grant.edition.file_key)
        grant.used += 1
        grant.save(update_fields=["used"])
        response = Response({"url": url})
        response["Cache-Control"] = "private, no-store"
        return response
