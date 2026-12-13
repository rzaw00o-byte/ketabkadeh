from django.conf import settings
from django.middleware.csrf import get_token, rotate_token
from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    inline_serializer,
)
from rest_framework import permissions, serializers, status
from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import LoginSerializer, RegisterSerializer, UserSerializer

# --- OpenAPI documentation ---

CSRF_HEADER = OpenApiParameter(
    name="X-CSRFToken",
    type=str,
    location=OpenApiParameter.HEADER,
    required=True,
    description="CSRF token obtained from the CSRF endpoint.",
)

CSRF_RESPONSE = inline_serializer(
    name="CsrfResponse",
    fields={
        "csrfToken": serializers.CharField(),
    },
)

REFRESH_RESPONSE = inline_serializer(
    name="RefreshResponse",
    fields={
        "detail": serializers.CharField(),
    },
)

AUTH_ERROR_RESPONSE = inline_serializer(
    name="AuthErrorResponse",
    fields={
        "error": inline_serializer(
            name="AuthErrorDetail",
            fields={
                "code": serializers.CharField(),
                "message": serializers.CharField(),
            },
        ),
    },
)


# --- JWT cookie helpers ---


def _cookie_names():
    return (
        settings.SIMPLE_JWT.get("AUTH_COOKIE", "access_token"),
        settings.SIMPLE_JWT.get("AUTH_COOKIE_REFRESH", "refresh_token"),
    )


def _set_cookie(response, name, token, lifetime, path):
    response.set_cookie(
        name,
        str(token),
        max_age=int(lifetime.total_seconds()),
        httponly=True,
        samesite=settings.SIMPLE_JWT.get("AUTH_COOKIE_SAMESITE", "Lax"),
        secure=settings.SIMPLE_JWT.get("AUTH_COOKIE_SECURE", False),
        path=path,
    )


def _set_access(response, refresh):
    access, _ = _cookie_names()
    _set_cookie(
        response,
        access,
        refresh.access_token,
        settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"],
        "/",
    )
    return response


def _set_cookies(response, user):
    _, refresh_name = _cookie_names()
    refresh = RefreshToken.for_user(user)
    _set_access(response, refresh)
    _set_cookie(
        response,
        refresh_name,
        refresh,
        settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"],
        "/api/v1/auth/",
    )
    return response


def _clear_cookies(response):
    access, refresh = _cookie_names()
    same_site = settings.SIMPLE_JWT.get("AUTH_COOKIE_SAMESITE", "Lax")
    response.delete_cookie(access, path="/", samesite=same_site)
    response.delete_cookie(
        refresh,
        path="/api/v1/auth/",
        samesite=same_site,
    )
    return response


# --- Base authentication views ---


class AuthResponseView(APIView):
    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        response["Cache-Control"] = "no-store, private"
        return response


class PublicAuthView(AuthResponseView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        SessionAuthentication().enforce_csrf(request)


# --- CSRF ---


class CsrfView(PublicAuthView):
    @extend_schema(
        tags=["Accounts"],
        summary="دریافت توکن CSRF",
        description=("دریافت توکن CSRF برای ارسال درخواست‌های تغییردهنده اطلاعات."),
        responses={200: CSRF_RESPONSE},
    )
    def get(self, request):
        return Response({"csrfToken": get_token(request)})


# --- Registration ---


class RegisterView(PublicAuthView):
    throttle_scope = "auth_register"

    @extend_schema(
        tags=["Accounts"],
        summary="ثبت‌نام کاربر",
        description=("ایجاد حساب کاربری و تنظیم کوکی‌های HttpOnly برای توکن دسترسی و تازه‌سازی."),
        parameters=[CSRF_HEADER],
        request=RegisterSerializer,
        responses={201: UserSerializer},
    )
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        rotate_token(request)
        return _set_cookies(
            Response(
                UserSerializer(user).data,
                status=status.HTTP_201_CREATED,
            ),
            user,
        )


# --- Login ---


class LoginView(PublicAuthView):
    throttle_scope = "auth_login"

    @extend_schema(
        tags=["Accounts"],
        summary="ورود کاربر",
        description=("اعتبارسنجی اطلاعات ورود و تنظیم توکن‌های JWT در کوکی‌های HttpOnly."),
        parameters=[CSRF_HEADER],
        request=LoginSerializer,
        responses={200: UserSerializer},
    )
    def post(self, request):
        serializer = LoginSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        rotate_token(request)
        return _set_cookies(
            Response(UserSerializer(user).data),
            user,
        )


# --- Refresh ---


class RefreshView(PublicAuthView):
    throttle_scope = "auth_refresh"

    @extend_schema(
        tags=["Accounts"],
        summary="تازه‌سازی توکن دسترسی",
        description=("صدور توکن دسترسی جدید با استفاده از کوکی refresh_token و توکن معتبر CSRF."),
        parameters=[CSRF_HEADER],
        request=None,
        responses={
            200: REFRESH_RESPONSE,
            401: AUTH_ERROR_RESPONSE,
        },
    )
    def post(self, request):
        _, refresh_name = _cookie_names()
        raw = request.COOKIES.get(refresh_name)

        if raw:
            try:
                refresh = RefreshToken(raw)
                JWTAuthentication().get_user(refresh)
                return _set_access(
                    Response({"detail": "ok"}),
                    refresh,
                )
            except (TokenError, AuthenticationFailed):
                pass

        return _clear_cookies(
            Response(
                {
                    "error": {
                        "code": "not_authenticated",
                        "message": "نشست نامعتبر یا منقضی است.",
                    }
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )
        )


# --- Logout ---


class LogoutView(PublicAuthView):
    @extend_schema(
        tags=["Accounts"],
        summary="خروج کاربر",
        description=("ابطال توکن تازه‌سازی در صورت وجود و حذف کوکی‌های احراز هویت."),
        parameters=[CSRF_HEADER],
        request=None,
        responses={204: None},
    )
    def post(self, request):
        _, refresh_name = _cookie_names()
        raw = request.COOKIES.get(refresh_name)

        if raw:
            try:
                RefreshToken(raw).blacklist()
            except TokenError:
                pass

        return _clear_cookies(Response(status=status.HTTP_204_NO_CONTENT))


# --- Session discovery ---


class SessionView(AuthResponseView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(
        tags=["Accounts"],
        summary="بررسی نشست کاربر",
        description="نمایش کاربر فعلی یا نشست مهمان، بدون ارسال توکن به فرانت‌اند.",
        responses={
            200: inline_serializer(
                name="SessionState",
                fields={
                    "user": UserSerializer(allow_null=True),
                    "can_refresh": serializers.BooleanField(),
                },
            ),
        },
    )
    def get(self, request):
        if request.user.is_authenticated:
            return Response({"user": UserSerializer(request.user).data, "can_refresh": False})
        _, refresh_name = _cookie_names()
        return Response({"user": None, "can_refresh": bool(request.COOKIES.get(refresh_name))})


# --- User profile ---


class MeView(AuthResponseView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        tags=["Accounts"],
        summary="دریافت اطلاعات حساب کاربری",
        description="نمایش اطلاعات کاربر احراز هویت‌شده.",
        responses={200: UserSerializer},
    )
    def get(self, request):
        return Response(UserSerializer(request.user).data)

    @extend_schema(
        tags=["Accounts"],
        summary="ویرایش اطلاعات حساب کاربری",
        description="به‌روزرسانی اطلاعات قابل ویرایش پروفایل.",
        parameters=[CSRF_HEADER],
        request=UserSerializer,
        responses={200: UserSerializer},
    )
    def patch(self, request):
        serializer = UserSerializer(
            request.user,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
