from rest_framework import serializers

from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    title = serializers.CharField(source="edition.book.title", read_only=True)
    format = serializers.CharField(source="edition.format", read_only=True)
    price = serializers.DecimalField(
        source="edition.price", max_digits=12, decimal_places=0, read_only=True
    )
    line_total = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ("edition", "title", "format", "price", "qty", "line_total")

    def get_line_total(self, obj):
        return int(obj.edition.price) * obj.qty


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ("items", "total")

    def get_total(self, obj):
        return sum(int(i.edition.price) * i.qty for i in obj.items.select_related("edition"))
