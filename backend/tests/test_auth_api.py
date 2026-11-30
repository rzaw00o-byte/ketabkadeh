import pytest

pytestmark = pytest.mark.django_db


def test_register_sets_httponly_cookies(client):
    res = client.post(
        "/api/v1/auth/register/",
        {"phone": "09120000001", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    assert res.status_code == 201
    assert res.cookies["access_token"]["httponly"]
    assert res.cookies["refresh_token"]["httponly"]
    assert res.json()["phone"] == "09120000001"


def test_register_duplicate_phone_rejected(client):
    client.post(
        "/api/v1/auth/register/",
        {"phone": "09120000002", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    res = client.post(
        "/api/v1/auth/register/",
        {"phone": "09120000002", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    assert res.status_code == 400


def test_login_and_me_with_cookie(client):
    client.post(
        "/api/v1/auth/register/",
        {"phone": "09120000003", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    client.cookies.clear()
    res = client.post(
        "/api/v1/auth/login/",
        {"phone": "09120000003", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    assert res.status_code == 200
    me = client.get("/api/v1/auth/me/")
    assert me.status_code == 200 and me.json()["phone"] == "09120000003"


def test_me_without_cookie_unauthorized(client):
    assert client.get("/api/v1/auth/me/").status_code == 401


def test_refresh_rotates_access(client):
    client.post(
        "/api/v1/auth/register/",
        {"phone": "09120000004", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    res = client.post("/api/v1/auth/refresh/")
    assert res.status_code == 200 and "access_token" in res.cookies


def test_logout_clears_cookies(client):
    client.post(
        "/api/v1/auth/register/",
        {"phone": "09120000005", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    res = client.post("/api/v1/auth/logout/")
    assert res.status_code == 204
    assert res.cookies["access_token"].value == ""
