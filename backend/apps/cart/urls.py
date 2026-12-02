from django.urls import path

from . import views

urlpatterns = [
    path("cart/", views.CartView.as_view()),
    path("cart/items/<int:edition>/", views.CartItemView.as_view()),
]
