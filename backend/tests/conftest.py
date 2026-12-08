import pytest
from django.core.cache.backends.locmem import LocMemCache
from rest_framework.throttling import ScopedRateThrottle


@pytest.fixture(autouse=True)
def isolate_auth_throttles(monkeypatch):
    cache = LocMemCache("auth-test-throttle", {})
    cache.clear()
    monkeypatch.setattr(ScopedRateThrottle, "cache", cache)
    yield
    cache.clear()
