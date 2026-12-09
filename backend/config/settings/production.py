from .base import *  # noqa: F403

DEBUG = False

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

SECURE_SSL_REDIRECT = env("SECURE_SSL_REDIRECT", "true").lower() == "true"

SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True

SIMPLE_JWT = {
    **SIMPLE_JWT,
    "AUTH_COOKIE_SECURE": True,
}

# --- HSTS security policy ---
SECURE_HSTS_SECONDS = 31536000

SECURE_HSTS_INCLUDE_SUBDOMAINS = (
    env(
        "SECURE_HSTS_INCLUDE_SUBDOMAINS",
        "false",
    ).lower()
    == "true"
)

SECURE_HSTS_PRELOAD = (
    env(
        "SECURE_HSTS_PRELOAD",
        "false",
    ).lower()
    == "true"
)

if SECURE_HSTS_PRELOAD and not SECURE_HSTS_INCLUDE_SUBDOMAINS:
    raise ImproperlyConfigured("HSTS preload requires HSTS includeSubDomains.")

# --- JWT security ---
if len(SIMPLE_JWT["SIGNING_KEY"]) < 32:
    raise ImproperlyConfigured("JWT_SIGNING_KEY باید حداقل ۳۲ بایت باشد.")

# --- Payment security ---
PAYMENT_SANDBOX_ENABLED = False
