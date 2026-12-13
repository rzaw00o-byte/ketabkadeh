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
        is_approved=True,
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


def test_new_review_requires_approval(client, book, django_user_model):
    user = django_user_model.objects.create_user(phone="09123456789", password="Test12345!")
    review = Review.objects.create(book=book, user=user, rating=5)

    assert review.is_approved is False
    assert get_reviews(client, book) == []
    assert client.get(f"/api/v1/books/{book.slug}/").json()["rating"] == {
        "average": None,
        "count": 0,
    }

    review.is_approved = True
    review.save(update_fields=["is_approved"])
    assert len(get_reviews(client, book)) == 1
    assert client.get(f"/api/v1/books/{book.slug}/").json()["rating"] == {
        "average": 5,
        "count": 1,
    }


def test_review_api_reapproval_after_edit(client, book, django_user_model):
    from rest_framework.test import APIClient

    user = django_user_model.objects.create_user(phone="09123456789", password="Test12345!")
    api = APIClient()
    api.force_authenticate(user=user)
    url = reviews_url(book)

    response = api.post(url, {"rating": 5, "comment": "نظر اول"}, format="json")
    assert response.status_code == 201
    review = Review.objects.get(book=book, user=user)
    assert not review.is_approved
    assert get_reviews(client, book) == []

    review.is_approved = True
    review.save(update_fields=["is_approved"])
    assert len(get_reviews(client, book)) == 1

    response = api.post(
        url, {"rating": 2, "comment": "نظر جدید", "is_approved": True}, format="json"
    )
    assert response.status_code == 200
    review.refresh_from_db()
    assert review.rating == 2
    assert not review.is_approved
    assert Review.objects.filter(book=book, user=user).count() == 1
    assert get_reviews(client, book) == []


def test_admin_can_approve_and_unpublish_review(client, book, django_user_model):
    admin_user = django_user_model.objects.create_superuser(
        phone="09123456780", password="Test12345!"
    )
    client.force_login(admin_user)
    user = create_review(book, django_user_model)
    review = Review.objects.get(book=book, user=user)
    review.is_approved = False
    review.save(update_fields=["is_approved"])
    url = reverse("admin:reviews_review_changelist")

    for action, expected in (("approve_reviews", True), ("unpublish_reviews", False)):
        response = client.post(url, {"action": action, "_selected_action": [review.pk]})
        assert response.status_code == 302
        review.refresh_from_db()
        assert review.is_approved is expected
