from datetime import timedelta

from django.conf import settings
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from minio import Minio
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.orders.models import Order
from apps.orders.serializers import OrderSerializer

from .models import DownloadGrant, Payment


def _presigned(object_name):
    import os

    access = settings.AWS_ACCESS_KEY_ID or os.environ.get("MINIO_ROOT_USER", "")
    secret = settings.AWS_SECRET_ACCESS_KEY or os.environ.get("MINIO_ROOT_PASSWORD", "")
    client = Minio(
        settings.MINIO_PUBLIC_ENDPOINT,
        access_key=access,
        secret_key=secret,
        secure=False,
        region="us-east-1",
    )
    return client.presigned_get_object(
        settings.AWS_STORAGE_BUCKET_NAME, object_name, expires=timedelta(minutes=5)
    )


class InitiateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order = get_object_or_404(Order, code=request.data.get("order"), user=request.user)
        payment, _ = Payment.objects.get_or_create(order=order, defaults={"amount": order.total})
        return Response(
            {"authority": payment.authority, "sandbox_url": f"/sandbox/pay/{payment.authority}/"}
        )


class SandboxView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, authority):
        ok_form = (
            "<form method=post action=/api/v1/payments/verify/>"
            f"<input type=hidden name=authority value={authority}>"
            "<input type=hidden name=status value=ok>"
            "<button>پرداخت موفق</button></form>"
        )
        nok_form = (
            "<form method=post action=/api/v1/payments/verify/>"
            f"<input type=hidden name=authority value={authority}>"
            "<input type=hidden name=status value=nok>"
            "<button>پرداخت ناموفق</button></form>"
        )
        html = (
            "<html dir=rtl><body style='font-family:sans-serif;padding:40px'>"
            "<h2>درگاه آزمایشی کتابکده</h2>" + ok_form + nok_form + "</body></html>"
        )
        return HttpResponse(html)


class VerifyView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        authority = request.data.get("authority") or request.POST.get("authority")
        ok = (request.data.get("status") or request.POST.get("status")) == "ok"
        payment = get_object_or_404(Payment, authority=authority)
        if payment.status == "ok":
            return Response(OrderSerializer(payment.order).data)
        if ok:
            payment.status = "ok"
            payment.save()
            payment.order.status = "paid"
            payment.order.save()
            for item in payment.order.items.filter(format="ebook"):
                DownloadGrant.objects.get_or_create(
                    order=payment.order,
                    edition=item.edition,
                    defaults={"expires_at": timezone.now() + timedelta(days=7)},
                )
        else:
            payment.status = "nok"
            payment.save()
        return Response(OrderSerializer(payment.order).data)


class DownloadView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, token):
        grant = get_object_or_404(DownloadGrant, token=token)
        if grant.expires_at < timezone.now() or grant.used >= grant.max_downloads:
            return Response(
                {"error": {"code": "grant_expired", "message": "مجوز دانلود منقضی یا تمام شده."}},
                status=410,
            )
        url = _presigned(grant.edition.file_key)
        grant.used += 1
        grant.save()
        return Response({"url": url})
