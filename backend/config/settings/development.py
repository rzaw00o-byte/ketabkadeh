from .base import *  # noqa: F401,F403

DEBUG = True

SIMPLE_JWT = {
    **SIMPLE_JWT,
    "SIGNING_KEY": env("JWT_SIGNING_KEY", default="dev-only-jwt-signing-key-0123456789abcdef"),
}
