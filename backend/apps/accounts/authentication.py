from django.conf import settings
from rest_framework_simplejwt.authentication import JWTAuthentication


class CookieJWTAuthentication(JWTAuthentication):
    """خواندن access token از کوکی httpOnly به‌جای هدر Authorization."""

    def authenticate(self, request):
        raw = request.COOKIES.get(settings.SIMPLE_JWT.get("AUTH_COOKIE", "access_token"))
        if not raw:
            return None
        validated = self.get_validated_token(raw)
        return self.get_user(validated), validated
