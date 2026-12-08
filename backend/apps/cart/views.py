from django.db import transaction
from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Edition

from .models import Cart, CartItem
from .pricing import max_quantity
from .serializers import CartAddSerializer, CartQuantitySerializer, CartSerializer


def cart_response(cart, status=200):
    cart = Cart.objects.prefetch_related(
        Prefetch("items", queryset=CartItem.objects.select_related("edition__book").order_by("pk"))
    ).get(pk=cart.pk)
    return Response(CartSerializer(cart).data, status=status)


def locked_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return Cart.objects.select_for_update().get(pk=cart.pk)


def quantity_error(edition, qty):
    limit = max_quantity(edition)
    if qty <= limit:
        return None
    message = "این نسخه قابل خرید نیست."
    if limit:
        message = f"حداکثر تعداد قابل خرید این نسخه {limit} است."
    return Response(
        {"error": {"code": "out_of_stock", "message": message, "fields": {}}},
        status=409,
    )


class CartView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        return cart_response(cart)

    @transaction.atomic
    def post(self, request):
        data = CartAddSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        values = data.validated_data
        cart = locked_cart(request.user)
        edition = get_object_or_404(Edition.objects.select_related("book"), pk=values["edition"])
        item = CartItem.objects.filter(cart=cart, edition=edition).first()
        old_qty = item.qty if item else 0
        qty = values["qty"]
        if values["mode"] == "increment":
            qty += old_qty
        elif values["mode"] == "merge":
            # Idempotent: retrying the import must not duplicate quantities.
            qty = max(old_qty, qty)
        error = quantity_error(edition, qty)
        if error is not None:
            return error
        if item is None:
            CartItem.objects.create(cart=cart, edition=edition, qty=qty)
            return cart_response(cart, status=201)
        item.qty = qty
        item.save(update_fields=["qty"])
        return cart_response(cart)

    @transaction.atomic
    def delete(self, request):
        cart = locked_cart(request.user)
        cart.items.all().delete()
        return cart_response(cart)


class CartItemView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def patch(self, request, edition):
        data = CartQuantitySerializer(data=request.data)
        data.is_valid(raise_exception=True)
        cart = locked_cart(request.user)
        item = get_object_or_404(
            CartItem.objects.select_related("edition__book"), cart=cart, edition_id=edition
        )
        qty = data.validated_data["qty"]
        error = quantity_error(item.edition, qty)
        if error is not None:
            return error
        item.qty = qty
        item.save(update_fields=["qty"])
        return cart_response(cart)

    @transaction.atomic
    def delete(self, request, edition):
        cart = locked_cart(request.user)
        item = get_object_or_404(CartItem, cart=cart, edition_id=edition)
        item.delete()
        return cart_response(cart)
