from django.shortcuts import get_object_or_404
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Edition

from .models import Cart, CartItem
from .serializers import CartSerializer


class CartView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        return Response(CartSerializer(cart).data)

    def post(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        edition = get_object_or_404(Edition, pk=request.data.get("edition"))
        qty = int(request.data.get("qty", 1))
        item, created = CartItem.objects.get_or_create(
            cart=cart, edition=edition, defaults={"qty": qty}
        )
        if not created:
            item.qty = qty
            item.save()
        return Response(CartSerializer(cart).data, status=201 if created else 200)


class CartItemView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, edition):
        item = get_object_or_404(CartItem, cart__user=request.user, edition_id=edition)
        item.qty = int(request.data.get("qty", 1))
        item.save()
        return Response(CartSerializer(item.cart).data)

    def delete(self, request, edition):
        item = get_object_or_404(CartItem, cart__user=request.user, edition_id=edition)
        cart = item.cart
        item.delete()
        return Response(CartSerializer(cart).data)
