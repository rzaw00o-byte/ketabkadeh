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


def test_guest_session_does_not_require_refresh(client):
    response = client.get("/api/v1/auth/session/")
    assert response.status_code == 200
    assert response.json() == {"user": None, "can_refresh": False}
    assert "no-store" in response["Cache-Control"]
    assert client.get("/api/v1/auth/me/").status_code == 401


def test_session_authenticated_and_refresh_hint(client):
    response = client.post(
        "/api/v1/auth/register/",
        {"phone": "09120000013", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    assert response.status_code == 201
    session = client.get("/api/v1/auth/session/").json()
    assert session["user"]["phone"] == "09120000013"
    assert session["can_refresh"] is False
    client.cookies["access_token"] = "invalid"
    assert client.get("/api/v1/auth/session/").json() == {
        "user": None,
        "can_refresh": True,
    }
    assert client.post("/api/v1/auth/refresh/").status_code == 200
    assert client.get("/api/v1/auth/session/").json()["user"]["phone"] == "09120000013"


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


def test_invalid_mobile_rejected(client):
    response = client.post(
        "/api/v1/auth/register/",
        {"phone": "123456", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    assert response.status_code == 400


def test_persian_mobile_normalized(client):
    response = client.post(
        "/api/v1/auth/register/",
        {"phone": "۰۹۱۲۰۰۰۰۰۰۶", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    assert response.status_code == 201
    assert response.json()["phone"] == "09120000006"


def test_refresh_after_invalid_access(client):
    client.post(
        "/api/v1/auth/register/",
        {"phone": "09120000007", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    client.cookies["access_token"] = "invalid"
    assert client.get("/api/v1/auth/me/").status_code == 401
    assert client.post("/api/v1/auth/refresh/").status_code == 200
    assert client.get("/api/v1/auth/me/").status_code == 200


def test_logout_revokes_refresh(client):
    client.post(
        "/api/v1/auth/register/",
        {"phone": "09120000008", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    token = client.cookies["refresh_token"].value
    assert client.post("/api/v1/auth/logout/").status_code == 204
    client.cookies["refresh_token"] = token
    assert client.post("/api/v1/auth/refresh/").status_code == 401


def test_profile_update_does_not_change_phone(client):
    client.post(
        "/api/v1/auth/register/",
        {"phone": "09120000009", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    response = client.patch(
        "/api/v1/auth/me/",
        {"first_name": "رضا", "last_name": "محمدی", "phone": "09120000099"},
        content_type="application/json",
    )
    assert response.status_code == 200
    assert response.json()["first_name"] == "رضا"
    assert response.json()["phone"] == "09120000009"


def test_csrf_required_for_login_and_profile():
    from django.test import Client

    client = Client(enforce_csrf_checks=True)
    payload = {"phone": "09120000010", "password": "Str0ng!Pass-123"}
    assert client.post("/api/v1/auth/register/", payload).status_code == 403
    csrf = client.get("/api/v1/auth/csrf/").json()["csrfToken"]
    assert client.post("/api/v1/auth/register/", payload, HTTP_X_CSRFTOKEN=csrf).status_code == 201
    assert (
        client.patch(
            "/api/v1/auth/me/", {"first_name": "رضا"}, content_type="application/json"
        ).status_code
        == 403
    )
    csrf = client.get("/api/v1/auth/csrf/").json()["csrfToken"]
    assert (
        client.patch(
            "/api/v1/auth/me/",
            {"first_name": "رضا"},
            content_type="application/json",
            HTTP_X_CSRFTOKEN=csrf,
        ).status_code
        == 200
    )


def test_login_rate_limit(client):
    payload = {"phone": "09120000011", "password": "not-the-right-password"}
    for _ in range(10):
        assert client.post("/api/v1/auth/login/", payload).status_code == 400
    assert client.post("/api/v1/auth/login/", payload).status_code == 429


def test_secure_cookie_configuration(client, settings):
    settings.SIMPLE_JWT = {**settings.SIMPLE_JWT, "AUTH_COOKIE_SECURE": True}
    response = client.post(
        "/api/v1/auth/register/",
        {"phone": "09120000012", "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    assert response.status_code == 201
    assert response.cookies["access_token"]["secure"]
    assert response.cookies["refresh_token"]["secure"]
