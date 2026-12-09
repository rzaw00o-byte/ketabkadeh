from rest_framework import serializers

from .models import Cart, CartItem
from .pricing import MAX_CART_QTY, SHIPPING_FLAT, max_quantity


class CartQuantitySerializer(serializers.Serializer):
    qty = serializers.IntegerField(min_value=1, max_value=MAX_CART_QTY)


class CartAddSerializer(CartQuantitySerializer):
    edition = serializers.IntegerField(min_value=1)
    qty = serializers.IntegerField(min_value=1, max_value=MAX_CART_QTY, default=1)
    mode = serializers.ChoiceField(
        choices=("set", "increment", "merge"),
        default="set",
    )


class CartItemSerializer(serializers.ModelSerializer):
    title = serializers.CharField(source="edition.book.title", read_only=True)
    slug = serializers.CharField(source="edition.book.slug", read_only=True)
    format = serializers.CharField(source="edition.format", read_only=True)
    price = serializers.DecimalField(
        source="edition.price",
        max_digits=12,
        decimal_places=0,
        read_only=True,
    )
    line_total = serializers.SerializerMethodField()
    max_qty = serializers.SerializerMethodField()
    available = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = (
            "edition",
            "title",
            "slug",
            "format",
            "price",
            "qty",
            "line_total",
            "max_qty",
            "available",
        )

    def get_line_total(self, obj) -> int:
        return int(obj.edition.price) * obj.qty

    def get_max_qty(self, obj) -> int:
        return max_quantity(obj.edition)

    def get_available(self, obj) -> bool:
        return obj.qty <= max_quantity(obj.edition)


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total = serializers.SerializerMethodField()
    shipping = serializers.SerializerMethodField()
    grand_total = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ("items", "total", "shipping", "grand_total")

    def get_total(self, obj) -> int:
        return sum(int(i.edition.price) * i.qty for i in obj.items.all())

    def get_shipping(self, obj) -> int:
        return SHIPPING_FLAT if any(i.edition.format == "print" for i in obj.items.all()) else 0

    def get_grand_total(self, obj) -> int:
        return self.get_total(obj) + self.get_shipping(obj)
