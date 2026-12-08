import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.catalog.models import Book, Category, Edition, Publisher

pytestmark = pytest.mark.django_db


@pytest.fixture
def setup_cart():
    user = get_user_model().objects.create_user(phone="09120000321", password="StrongPass!123")
    client = APIClient()
    client.force_authenticate(user=user)
    pub = Publisher.objects.create(name="Cart pub")
    cat = Category.objects.create(name="Cart category")
    book = Book.objects.create(title="Cart book", publisher=pub, category=cat)
    printed = Edition.objects.create(book=book, format="print", price=120000, stock=5)
    ebook = Edition.objects.create(
        book=book, format="ebook", price=40000, file_key="ebooks/demo.pdf"
    )
    return client, printed, ebook


def add(client, edition, qty=1, mode="set"):
    return client.post(
        "/api/v1/cart/", {"edition": edition.pk, "qty": qty, "mode": mode}, format="json"
    )


@pytest.mark.parametrize("qty", [0, -1, "abc", 1.5, 100, None])
def test_invalid_qty(setup_cart, qty):
    client, printed, _ = setup_cart
    assert add(client, printed, qty).status_code == 400
    assert client.get("/api/v1/cart/").json()["items"] == []


def test_stock_limit_and_price(setup_cart):
    client, printed, _ = setup_cart
    assert add(client, printed, 6).status_code == 409
    data = add(client, printed, 2).json()
    assert data["total"] == 240000
    assert data["shipping"] == 50000
    assert data["grand_total"] == 290000
    assert data["items"][0]["max_qty"] == 5
    assert (
        client.patch(f"/api/v1/cart/items/{printed.pk}/", {"qty": 6}, format="json").status_code
        == 409
    )
    assert client.get("/api/v1/cart/").json()["items"][0]["qty"] == 2


def test_merge_and_increment(setup_cart):
    client, printed, _ = setup_cart
    assert add(client, printed, 2).status_code == 201
    assert add(client, printed, 1, "increment").json()["items"][0]["qty"] == 3
    for _ in range(2):
        assert add(client, printed, 4, "merge").json()["items"][0]["qty"] == 4
    assert add(client, printed, 1, "merge").json()["items"][0]["qty"] == 4


def test_ebook_and_clear(setup_cart):
    client, _, ebook = setup_cart
    assert add(client, ebook, 2).status_code == 409
    data = add(client, ebook).json()
    assert data["shipping"] == 0
    assert data["grand_total"] == 40000
    assert client.delete("/api/v1/cart/").json()["items"] == []


def test_missing_ebook_and_inactive_book(setup_cart):
    client, printed, ebook = setup_cart
    ebook.file_key = ""
    ebook.save(update_fields=["file_key"])
    assert add(client, ebook).status_code == 409
    printed.book.is_active = False
    printed.book.save(update_fields=["is_active"])
    assert add(client, printed).status_code == 409


def test_stock_change_visible(setup_cart):
    client, printed, _ = setup_cart
    assert add(client, printed, 3).status_code == 201
    printed.stock = 2
    printed.save(update_fields=["stock"])
    item = client.get("/api/v1/cart/").json()["items"][0]
    assert item["available"] is False
    assert item["max_qty"] == 2


def test_carts_are_private(setup_cart):
    client, printed, _ = setup_cart
    assert add(client, printed).status_code == 201
    other = get_user_model().objects.create_user(phone="09120000322", password="StrongPass!123")
    client.force_authenticate(user=other)
    assert client.get("/api/v1/cart/").json()["items"] == []
    assert client.delete(f"/api/v1/cart/items/{printed.pk}/").status_code == 404
