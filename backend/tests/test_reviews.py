import pytest
from django.urls import reverse

from apps.catalog.models import Book, Category, Publisher
from apps.reviews.models import Review


@pytest.fixture
def book(db):
    return Book.objects.create(
        title="کتاب آزمایشی نظرات",
        slug="review-test-book",
        publisher=Publisher.objects.create(name="ناشر آزمایشی"),
        category=Category.objects.create(name="دسته آزمایشی"),
    )


def create_review(book, django_user_model, first_name=""):
    user = django_user_model.objects.create_user(
        phone="09123456789",
        password="Test12345!",
    )

    user.first_name = first_name
    user.save(update_fields=["first_name"])

    Review.objects.create(
        book=book,
        user=user,
        rating=5,
        comment="کتاب بسیار خوبی است.",
    )

    return user


def reviews_url(book):
    return reverse(
        "book-reviews",
        kwargs={"slug": book.slug},
    )


def get_reviews(client, book):
    response = client.get(reviews_url(book))

    assert response.status_code == 200
    return response.json()


def test_review_displays_user_first_name(client, book, django_user_model):
    create_review(
        book,
        django_user_model,
        first_name="رضا",
    )

    reviews = get_reviews(client, book)

    assert len(reviews) == 1
    assert reviews[0]["user_name"] == "رضا"


def test_review_displays_default_name_when_empty(client, book, django_user_model):
    create_review(
        book,
        django_user_model,
        first_name="",
    )

    reviews = get_reviews(client, book)

    assert len(reviews) == 1
    assert reviews[0]["user_name"] == "کاربر کتابکده"


def test_review_displays_default_name_when_whitespace(client, book, django_user_model):
    create_review(
        book,
        django_user_model,
        first_name="   ",
    )

    reviews = get_reviews(client, book)

    assert len(reviews) == 1
    assert reviews[0]["user_name"] == "کاربر کتابکده"


def test_public_review_does_not_expose_user_phone(client, book, django_user_model):
    user = create_review(
        book,
        django_user_model,
        first_name="",
    )

    response = client.get(reviews_url(book))

    assert response.status_code == 200
    assert user.phone not in response.content.decode("utf-8")

    reviews = response.json()

    assert len(reviews) == 1
    assert "phone" not in reviews[0]
    assert reviews[0]["user_name"] == "کاربر کتابکده"
