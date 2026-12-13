from datetime import timedelta

import pytest
from django.contrib import admin
from django.urls import reverse
from django.utils import timezone

from apps.catalog.models import Book, Category, Edition, Publisher
from apps.orders.models import Order
from apps.orders.services import advance_shipping
from apps.payments.models import DownloadGrant, Payment

pytestmark = pytest.mark.django_db


@pytest.fixture
def editions(db):
    pub = Publisher.objects.create(name="TestPub")
    cat = Category.objects.create(name="TestCat")
    book = Book.objects.create(title="TestBook", publisher=pub, category=cat)
    p = Edition.objects.create(book=book, format="print", price=100000, stock=5)
    e = Edition.objects.create(book=book, format="ebook", price=50000, file_key="ebooks/test.epub")
    return p, e


def _register(client, phone="09120000021"):
    res = client.post(
        "/api/v1/auth/register/",
        {"phone": phone, "password": "Str0ng!Pass-123"},
        content_type="application/json",
    )
    assert res.status_code == 201
    return client


def _add(client, edition, qty=1):
    return client.post(
        "/api/v1/cart/", {"edition": edition, "qty": qty}, content_type="application/json"
    )


def _order(client):
    return client.post(
        "/api/v1/orders/",
        {"address": "تهران، خیابان نمونه، پلاک ۱۰"},
        content_type="application/json",
    )


def test_cart_requires_auth(client, editions):
    assert client.get("/api/v1/cart/").status_code == 401


def test_cart_add_and_total(client, editions):
    _register(client)
    res = _add(client, editions[0].pk, 2)
    assert res.status_code == 201
    assert res.json()["total"] == 200000


def test_cart_update_qty(client, editions):
    _register(client)
    _add(client, editions[0].pk, 1)
    res = client.patch(
        f"/api/v1/cart/items/{editions[0].pk}/", {"qty": 3}, content_type="application/json"
    )
    assert res.json()["items"][0]["qty"] == 3


def test_cart_remove(client, editions):
    _register(client)
    _add(client, editions[0].pk, 1)
    res = client.delete(f"/api/v1/cart/items/{editions[0].pk}/")
    assert res.json()["items"] == []


def test_order_empty_cart_400(client, editions):
    _register(client)
    assert _order(client).status_code == 400


def test_order_snapshot_stock_shipping(client, editions):
    _register(client)
    _add(client, editions[0].pk, 2)
    res = _order(client)
    assert res.status_code == 201
    data = res.json()
    assert data["subtotal"] == "200000"
    assert data["shipping"] == "50000"
    assert data["total"] == "250000"
    assert data["items"][0]["unit_price"] == "100000"
    editions[0].refresh_from_db()
    assert editions[0].stock == 3
    assert client.get("/api/v1/cart/").json()["items"] == []


def test_order_out_of_stock_409(client, editions):
    _register(client)
    assert _add(client, editions[0].pk, 2).status_code == 201
    # موجودی بعد از افزودن به سبد تغییر می‌کند؛ ثبت سفارش باید دوباره بررسی کند.
    editions[0].stock = 1
    editions[0].save(update_fields=["stock"])
    assert _order(client).status_code == 409


def test_order_ebook_no_shipping(client, editions):
    _register(client)
    _add(client, editions[1].pk, 1)
    data = _order(client).json()
    assert data["shipping"] == "0"


def _pay(client, code):
    init = client.post(
        "/api/v1/payments/initiate/", {"order": code}, content_type="application/json"
    )
    return init.json()["authority"]


def test_verify_idempotent(client, editions):
    _register(client)
    _add(client, editions[1].pk, 1)
    code = _order(client).json()["code"]
    authority = _pay(client, code)
    first = client.post(
        "/api/v1/payments/verify/",
        {"authority": authority, "status": "ok"},
        content_type="application/json",
    )
    second = client.post(
        "/api/v1/payments/verify/",
        {"authority": authority, "status": "ok"},
        content_type="application/json",
    )
    assert first.json()["status"] == second.json()["status"] == "paid"
    assert DownloadGrant.objects.count() == 1


def test_verify_nok_not_paid(client, editions):
    _register(client)
    _add(client, editions[0].pk, 1)
    code = _order(client).json()["code"]
    authority = _pay(client, code)
    res = client.post(
        "/api/v1/payments/verify/",
        {"authority": authority, "status": "nok"},
        content_type="application/json",
    )
    assert res.json()["status"] != "paid"


def test_grant_created_for_ebook(client, editions):
    _register(client)
    _add(client, editions[1].pk, 1)
    code = _order(client).json()["code"]
    authority = _pay(client, code)
    client.post(
        "/api/v1/payments/verify/",
        {"authority": authority, "status": "ok"},
        content_type="application/json",
    )
    assert DownloadGrant.objects.filter(edition=editions[1]).exists()


def test_download_presigned_and_used(client, editions, monkeypatch):
    _register(client)
    _add(client, editions[1].pk, 1)
    code = _order(client).json()["code"]
    authority = _pay(client, code)
    client.post(
        "/api/v1/payments/verify/",
        {"authority": authority, "status": "ok"},
        content_type="application/json",
    )
    monkeypatch.setattr("apps.payments.views._presigned", lambda name: "http://fake/obj")
    grant = DownloadGrant.objects.first()
    res = client.get(f"/api/v1/downloads/{grant.token}/")
    assert res.status_code == 200
    assert res.json()["url"] == "http://fake/obj"
    grant.refresh_from_db()
    assert grant.used == 1


def test_download_limit_410(client, editions, monkeypatch):
    _register(client)
    _add(client, editions[1].pk, 1)
    code = _order(client).json()["code"]
    authority = _pay(client, code)
    client.post(
        "/api/v1/payments/verify/",
        {"authority": authority, "status": "ok"},
        content_type="application/json",
    )
    monkeypatch.setattr("apps.payments.views._presigned", lambda name: "http://fake/obj")
    grant = DownloadGrant.objects.first()
    grant.used = grant.max_downloads
    grant.save()
    assert client.get(f"/api/v1/downloads/{grant.token}/").status_code == 410


def test_download_expired_410(client, editions, monkeypatch):
    _register(client)
    _add(client, editions[1].pk, 1)
    code = _order(client).json()["code"]
    authority = _pay(client, code)
    client.post(
        "/api/v1/payments/verify/",
        {"authority": authority, "status": "ok"},
        content_type="application/json",
    )
    monkeypatch.setattr("apps.payments.views._presigned", lambda name: "http://fake/obj")
    grant = DownloadGrant.objects.first()
    grant.expires_at = timezone.now() - timedelta(days=1)
    grant.save()
    assert client.get(f"/api/v1/downloads/{grant.token}/").status_code == 410


def test_order_detail_owner_only(client, editions):
    _register(client)
    _add(client, editions[0].pk, 1)
    code = _order(client).json()["code"]
    other = _register(client, phone="09120000022")
    assert other.get(f"/api/v1/orders/{code}/").status_code == 404


def test_print_requires_address(client, editions):
    _register(client)
    _add(client, editions[0].pk, 1)
    res = client.post("/api/v1/orders/", {}, content_type="application/json")
    assert res.status_code == 400
    assert not Order.objects.exists()
    editions[0].refresh_from_db()
    assert editions[0].stock == 5
    assert len(client.get("/api/v1/cart/").json()["items"]) == 1


def test_failed_payment_releases_stock_once(client, editions):
    _register(client)
    _add(client, editions[0].pk, 2)
    code = _order(client).json()["code"]
    authority = _pay(client, code)
    for _ in range(2):
        res = client.post(
            "/api/v1/payments/verify/",
            {"authority": authority, "status": "nok"},
            content_type="application/json",
        )
        assert res.json()["status"] == "cancelled"
    editions[0].refresh_from_db()
    assert editions[0].stock == 5
    assert Payment.objects.get(authority=authority).status == "nok"
    assert (
        client.post(
            "/api/v1/payments/verify/",
            {"authority": authority, "status": "ok"},
            content_type="application/json",
        ).status_code
        == 409
    )


def test_cancel_pending_once(client, editions):
    _register(client)
    _add(client, editions[0].pk, 2)
    code = _order(client).json()["code"]
    for _ in range(2):
        assert client.post(f"/api/v1/orders/{code}/cancel/").json()["status"] == "cancelled"
    editions[0].refresh_from_db()
    assert editions[0].stock == 5


def test_payment_and_download_owner_only(client, editions):
    _register(client)
    _add(client, editions[1].pk, 1)
    code = _order(client).json()["code"]
    authority = _pay(client, code)
    client.post(
        "/api/v1/payments/verify/",
        {"authority": authority, "status": "ok"},
        content_type="application/json",
    )
    token = DownloadGrant.objects.get().token
    assert client.post(f"/api/v1/orders/{code}/cancel/").status_code == 409
    _register(client, phone="09120000023")
    assert (
        client.post(
            "/api/v1/payments/verify/",
            {"authority": authority, "status": "ok"},
            content_type="application/json",
        ).status_code
        == 404
    )
    assert client.get(f"/api/v1/downloads/{token}/").status_code == 404
    assert client.post(f"/api/v1/orders/{code}/cancel/").status_code == 404


def test_sandbox_disabled(client, editions, settings):
    _register(client)
    _add(client, editions[1].pk, 1)
    code = _order(client).json()["code"]
    settings.PAYMENT_SANDBOX_ENABLED = False
    assert (
        client.post(
            "/api/v1/payments/initiate/", {"order": code}, content_type="application/json"
        ).status_code
        == 403
    )


def test_anonymous_cannot_verify(client, editions):
    _register(client)
    _add(client, editions[1].pk, 1)
    code = _order(client).json()["code"]
    authority = _pay(client, code)
    client.cookies.clear()
    assert (
        client.post(
            "/api/v1/payments/verify/",
            {"authority": authority, "status": "ok"},
            content_type="application/json",
        ).status_code
        == 401
    )


def test_paid_mixed_order_shipping_and_download(client, editions, monkeypatch):
    _register(client)
    for edition in editions:
        assert _add(client, edition.pk).status_code == 201
    data = _order(client).json()
    assert data["shipping_status"] == "not_started"
    code = data["code"]
    authority = _pay(client, code)
    payload = {"authority": authority, "status": "ok"}
    response = client.post("/api/v1/payments/verify/", payload, content_type="application/json")
    assert response.status_code == 200
    assert response.json()["shipping_status"] == "preparing"
    selected = Order.objects.filter(code=code)
    assert advance_shipping(selected, Order.ShippingStatus.DELIVERED) == 0
    assert advance_shipping(selected, Order.ShippingStatus.SHIPPED) == 1
    assert advance_shipping(selected, Order.ShippingStatus.SHIPPED) == 0
    # Repeated verification must not reset shipping progress.
    response = client.post("/api/v1/payments/verify/", payload, content_type="application/json")
    assert response.json()["shipping_status"] == "shipped"
    assert advance_shipping(selected, Order.ShippingStatus.DELIVERED) == 1
    assert advance_shipping(selected, Order.ShippingStatus.SHIPPED) == 0
    order = client.get(f"/api/v1/orders/{code}/").json()
    assert order["status"] == "paid"
    assert order["shipping_status"] == "delivered"
    assert client.get("/api/v1/orders/list/").json()[0]["shipping_status"] == "delivered"
    assert client.post(f"/api/v1/orders/{code}/cancel/").status_code == 409
    monkeypatch.setattr("apps.payments.views._presigned", lambda name: "http://fake/obj")
    token = DownloadGrant.objects.get(order__code=code).token
    assert client.get(f"/api/v1/downloads/{token}/").status_code == 200


@pytest.mark.parametrize("format_index, result", [(0, None), (0, "nok"), (1, "ok")])
def test_shipping_rejects_unpaid_cancelled_and_digital(client, editions, format_index, result):
    _register(client)
    assert _add(client, editions[format_index].pk).status_code == 201
    code = _order(client).json()["code"]
    if result:
        response = client.post(
            "/api/v1/payments/verify/",
            {"authority": _pay(client, code), "status": result},
            content_type="application/json",
        )
        assert response.status_code == 200
    selected = Order.objects.filter(code=code)
    assert selected.get().shipping_status == "not_started"
    assert advance_shipping(selected, Order.ShippingStatus.SHIPPED) == 0
    assert advance_shipping(selected, Order.ShippingStatus.DELIVERED) == 0


def test_shipping_admin_actions_require_permission(client, editions, django_user_model, rf):
    _register(client)
    assert _add(client, editions[0].pk).status_code == 201
    code = _order(client).json()["code"]
    response = client.post(
        "/api/v1/payments/verify/",
        {"authority": _pay(client, code), "status": "ok"},
        content_type="application/json",
    )
    assert response.status_code == 200
    order = Order.objects.get(code=code)
    staff = django_user_model.objects.create_user(phone="09120000088", is_staff=True)
    request = rf.get("/admin/orders/order/")
    request.user = staff
    model_admin = admin.site._registry[Order]
    assert "mark_shipped" not in model_admin.get_actions(request)
    manager = django_user_model.objects.create_superuser(phone="09120000089")
    request.user = manager
    assert "mark_shipped" in model_admin.get_actions(request)
    assert not model_admin.has_change_permission(request, order)
    client.force_login(manager)
    url = reverse("admin:orders_order_changelist")
    for action, expected in [("mark_shipped", "shipped"), ("mark_delivered", "delivered")]:
        response = client.post(url, {"action": action, "_selected_action": [order.pk]})
        assert response.status_code == 302
        order.refresh_from_db()
        assert order.shipping_status == expected
        assert order.status == "paid"
