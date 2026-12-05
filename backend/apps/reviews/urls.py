from django.urls import path

from . import views

urlpatterns = [
    path("reviews/<str:slug>/", views.BookReviewsView.as_view(), name="book-reviews"),
]
