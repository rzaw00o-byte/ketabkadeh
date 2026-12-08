from django.conf import settings
from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken


class CookieJWTAuthentication(JWTAuthentication):
    """Authenticate HttpOnly JWT cookies; require CSRF on unsafe requests."""

    def authenticate(self, request):
        raw = request.COOKIES.get(settings.SIMPLE_JWT.get("AUTH_COOKIE", "access_token"))
        if not raw:
            return None
        try:
            validated = self.get_validated_token(raw)
            user = self.get_user(validated)
        except (InvalidToken, AuthenticationFailed):
            # Public catalog pages must still work when an old cookie has expired.
            # Protected endpoints will return 401 and the client may refresh once.
            return None
        SessionAuthentication().enforce_csrf(request)
        return user, validated
