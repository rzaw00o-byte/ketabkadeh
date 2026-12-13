from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Book

from .models import Review
from .serializers import ReviewCreateSerializer, ReviewSerializer

# --- OpenAPI documentation ---

CSRF_HEADER = OpenApiParameter(
    name="X-CSRFToken",
    type=str,
    location=OpenApiParameter.HEADER,
    required=True,
    description="CSRF token obtained from the CSRF endpoint.",
)

BOOK_SLUG_PARAMETER = OpenApiParameter(
    name="slug",
    type=str,
    location=OpenApiParameter.PATH,
    required=True,
    description="نامک اختصاصی کتاب.",
)


# --- Review endpoints ---


class BookReviewsView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    @extend_schema(
        tags=["Reviews"],
        summary="دریافت نظرات کتاب",
        description=(
            "نمایش فهرست نظرات و امتیازهای تأییدشده برای کتاب. "
            "مشاهده نظرات برای تمام کاربران و بازدیدکنندگان آزاد است."
        ),
        parameters=[BOOK_SLUG_PARAMETER],
        responses={200: ReviewSerializer(many=True)},
    )
    def get(self, request, slug):
        book = get_object_or_404(Book, slug=slug)

        return Response(
            ReviewSerializer(
                book.reviews.filter(is_approved=True).select_related("user"),
                many=True,
            ).data
        )

    @extend_schema(
        tags=["Reviews"],
        summary="ثبت یا ویرایش نظر کتاب",
        description=(
            "ثبت امتیاز و نظر توسط کاربر احراز هویت‌شده. "
            "هر کاربر برای هر کتاب یک نظر دارد. "
            "در صورت وجود نظر قبلی، همان نظر به‌روزرسانی می‌شود. نظر تا تأیید مدیر عمومی نیست."
        ),
        parameters=[BOOK_SLUG_PARAMETER, CSRF_HEADER],
        request=ReviewCreateSerializer,
        responses={
            200: ReviewSerializer,
            201: ReviewSerializer,
        },
    )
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
                "is_approved": False,
            },
        )

        return Response(
            ReviewSerializer(review).data,
            status=201 if created else 200,
        )
