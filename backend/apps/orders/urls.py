from django.urls import path

from . import views

urlpatterns = [
    path("orders/", views.OrderCreateView.as_view()),
    path("orders/list/", views.OrderListView.as_view()),
    path("orders/<str:code>/cancel/", views.OrderCancelView.as_view()),
    path("orders/<str:code>/", views.OrderDetailView.as_view()),
]
