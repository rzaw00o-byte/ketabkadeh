from django.conf import settings
from django.middleware.csrf import get_token, rotate_token
from rest_framework import permissions, status
from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import LoginSerializer, RegisterSerializer, UserSerializer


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
    response.delete_cookie(refresh, path="/api/v1/auth/", samesite=same_site)
    return response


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


class CsrfView(PublicAuthView):
    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class RegisterView(PublicAuthView):
    throttle_scope = "auth_register"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        rotate_token(request)
        return _set_cookies(
            Response(UserSerializer(user).data, status=status.HTTP_201_CREATED), user
        )


class LoginView(PublicAuthView):
    throttle_scope = "auth_login"

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        rotate_token(request)
        return _set_cookies(Response(UserSerializer(user).data), user)


class RefreshView(PublicAuthView):
    throttle_scope = "auth_refresh"

    def post(self, request):
        _, refresh_name = _cookie_names()
        raw = request.COOKIES.get(refresh_name)
        if raw:
            try:
                refresh = RefreshToken(raw)
                JWTAuthentication().get_user(refresh)
                return _set_access(Response({"detail": "ok"}), refresh)
            except (TokenError, AuthenticationFailed):
                pass
        return _clear_cookies(
            Response(
                {"error": {"code": "not_authenticated", "message": "نشست نامعتبر یا منقضی است."}},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        )


class LogoutView(PublicAuthView):
    def post(self, request):
        _, refresh_name = _cookie_names()
        raw = request.COOKIES.get(refresh_name)
        if raw:
            try:
                RefreshToken(raw).blacklist()
            except TokenError:
                pass
        return _clear_cookies(Response(status=status.HTTP_204_NO_CONTENT))


class MeView(AuthResponseView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
