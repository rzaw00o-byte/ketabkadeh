from django.conf import settings
from drf_spectacular.extensions import OpenApiAuthenticationExtension


class CookieJWTAuthenticationScheme(OpenApiAuthenticationExtension):
    """OpenAPI documentation for HttpOnly JWT cookie authentication."""

    target_class = "apps.accounts.authentication.CookieJWTAuthentication"
    name = "cookieJwtAuth"
    priority = 1

    def get_security_definition(self, auto_schema):
        return {
            "type": "apiKey",
            "in": "cookie",
            "name": settings.SIMPLE_JWT.get("AUTH_COOKIE", "access_token"),
            "description": (
                "JWT access token stored in an HttpOnly cookie. "
                "Unsafe requests also require a valid CSRF token."
            ),
        }
