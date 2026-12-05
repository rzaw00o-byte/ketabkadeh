from django.shortcuts import get_object_or_404
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Book

from .models import Review
from .serializers import ReviewCreateSerializer, ReviewSerializer


class BookReviewsView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get(self, request, slug):
        book = get_object_or_404(Book, slug=slug)
        return Response(ReviewSerializer(book.reviews.select_related("user"), many=True).data)

    def post(self, request, slug):
        book = get_object_or_404(Book, slug=slug)
        s = ReviewCreateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        review, created = Review.objects.update_or_create(
            book=book,
            user=request.user,
            defaults={
                "rating": s.validated_data["rating"],
                "comment": s.validated_data.get("comment", ""),
            },
        )
        return Response(ReviewSerializer(review).data, status=201 if created else 200)
