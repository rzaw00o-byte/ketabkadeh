from rest_framework import serializers

from apps.payments.models import DownloadGrant

from .models import Order, OrderItem


class OrderCreateSerializer(serializers.Serializer):
    address = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ("edition", "title", "format", "unit_price", "qty")


class GrantSerializer(serializers.ModelSerializer):
    title = serializers.CharField(source="edition.book.title", read_only=True)

    class Meta:
        model = DownloadGrant
        fields = ("token", "title", "expires_at", "used", "max_downloads")


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    grants = GrantSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = (
            "code",
            "status",
            "shipping_status",
            "subtotal",
            "shipping",
            "total",
            "created_at",
            "address",
            "items",
            "grants",
        )
        read_only_fields = ("shipping_status",)
