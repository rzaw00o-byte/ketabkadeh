from django.conf import settings
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import LoginSerializer, RegisterSerializer, UserSerializer

ACCESS_COOKIE = settings.SIMPLE_JWT.get("AUTH_COOKIE", "access_token")
REFRESH_COOKIE = settings.SIMPLE_JWT.get("AUTH_COOKIE_REFRESH", "refresh_token")
ACCESS_MAX_AGE = int(settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"].total_seconds())
REFRESH_MAX_AGE = int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds())


def _set_cookies(response, user):
    refresh = RefreshToken.for_user(user)
    response.set_cookie(
        ACCESS_COOKIE,
        str(refresh.access_token),
        max_age=ACCESS_MAX_AGE,
        httponly=True,
        samesite="Lax",
        secure=False,
        path="/",
    )
    response.set_cookie(
        REFRESH_COOKIE,
        str(refresh),
        max_age=REFRESH_MAX_AGE,
        httponly=True,
        samesite="Lax",
        secure=False,
        path="/api/v1/auth/",
    )
    return response


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return _set_cookies(
            Response(UserSerializer(user).data, status=status.HTTP_201_CREATED), user
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        return _set_cookies(Response(UserSerializer(user).data), user)


class RefreshView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        raw = request.COOKIES.get(REFRESH_COOKIE)
        if not raw:
            return Response(
                {"error": {"code": "not_authenticated", "message": "ابتدا وارد شوید."}}, status=401
            )
        try:
            refresh = RefreshToken(raw)
        except TokenError:
            return Response(
                {"error": {"code": "not_authenticated", "message": "نشست نامعتبر است."}}, status=401
            )
        response = Response({"detail": "ok"})
        response.set_cookie(
            ACCESS_COOKIE,
            str(refresh.access_token),
            max_age=ACCESS_MAX_AGE,
            httponly=True,
            samesite="Lax",
            secure=False,
            path="/",
        )
        return response


class LogoutView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        response = Response(status=status.HTTP_204_NO_CONTENT)
        response.delete_cookie(ACCESS_COOKIE, path="/")
        response.delete_cookie(REFRESH_COOKIE, path="/api/v1/auth/")
        return response


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)
