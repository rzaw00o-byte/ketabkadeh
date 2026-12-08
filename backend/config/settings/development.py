from .base import *  # noqa: F401,F403

DEBUG = True

CSRF_TRUSTED_ORIGINS = [
    "http://localhost",
    "http://localhost:3001",
    "http://127.0.0.1",
    "http://127.0.0.1:3001",
]

SIMPLE_JWT = {
    **SIMPLE_JWT,
    "SIGNING_KEY": env(
        "JWT_SIGNING_KEY",
        default="dev-only-jwt-signing-key-0123456789abcdef",
    ),
}

PAYMENT_SANDBOX_ENABLED = True
