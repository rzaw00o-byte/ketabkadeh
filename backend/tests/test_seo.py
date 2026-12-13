import pytest

from apps.catalog.models import Author, Book, Category, Publisher
from apps.seo.models import SlugRedirect, record_redirect


@pytest.fixture
def book(db):
    return Book.objects.create(
        title="عنوان",
        slug="a",
        publisher=Publisher.objects.create(name="ناشر"),
        category=Category.objects.create(name="دسته"),
    )


def change_slug(obj, slug):
    obj.slug = slug
    obj.save()


def test_changing_book_slug_creates_redirect(book):
    change_slug(book, "b")
    redirect = SlugRedirect.objects.get()
    assert (redirect.old_path, redirect.new_path) == ("/book/a", "/book/b")


def test_unchanged_slug_creates_no_redirect(book):
    book.description = "متن جدید"
    book.save()
    assert SlugRedirect.objects.count() == 0


def test_redirect_chain_is_flattened(book):
    change_slug(book, "b")
    change_slug(book, "c")
    pairs = set(SlugRedirect.objects.values_list("old_path", "new_path"))
    assert pairs == {("/book/a", "/book/c"), ("/book/b", "/book/c")}


def test_going_back_to_old_slug_removes_loop(book):
    change_slug(book, "b")
    change_slug(book, "a")
    pairs = set(SlugRedirect.objects.values_list("old_path", "new_path"))
    assert pairs == {("/book/b", "/book/a")}


def test_author_slug_change_creates_redirect(db):
    author = Author.objects.create(name="نویسنده", slug="x")
    change_slug(author, "y")
    assert SlugRedirect.objects.get().old_path == "/author/x"


def test_same_path_is_ignored(db):
    record_redirect("/book/a", "/book/a")
    assert SlugRedirect.objects.count() == 0


def test_redirect_str(db):
    record_redirect("/book/a", "/book/b")
    assert str(SlugRedirect.objects.get()) == "/book/a → /book/b"


def test_category_slug_change_redirects_descendants(db):
    parent = Category.objects.create(name="والد", slug="parent")
    child = Category.objects.create(name="فرزند", slug="child", parent=parent)
    change_slug(parent, "new-parent")
    assert SlugRedirect.objects.get(old_path="/category/parent").new_path == "/category/new-parent"
    assert (
        SlugRedirect.objects.get(old_path="/category/parent/child").new_path
        == Category.objects.get(pk=child.pk).path
    )


def test_category_move_redirects_old_path(db):
    root = Category.objects.create(name="ریشه", slug="root")
    child = Category.objects.create(name="فرزند", slug="child")
    child.parent = root
    child.save()
    assert SlugRedirect.objects.get(old_path="/category/child").new_path == "/category/root/child"


def test_sitemap_excludes_nonindexable_book(client, book):
    assert "/book/a" in {item["path"] for item in client.get("/api/v1/seo/sitemap/").json()}
    book.is_indexable = False
    book.save()
    assert "/book/a" not in {item["path"] for item in client.get("/api/v1/seo/sitemap/").json()}


def test_redirect_endpoint(client, book):
    change_slug(book, "b")
    response = client.get("/api/v1/seo/redirect/", {"path": "/book/a"})
    assert response.status_code == 200
    assert response.json()["new_path"] == "/book/b"


def test_book_rating_uses_reviews(client, book, django_user_model):
    from apps.reviews.models import Review

    user = django_user_model.objects.create_user(phone="09123456789", password="Test12345!")
    Review.objects.create(book=book, user=user, rating=4, is_approved=True)
    assert client.get("/api/v1/books/a/").json()["rating"] == {"average": 4, "count": 1}


def test_reused_book_slug_is_not_redirected(book):
    change_slug(book, "b")
    Book.objects.create(
        title="عنوان دوم", slug="a", publisher=book.publisher, category=book.category
    )
    assert not SlugRedirect.objects.filter(old_path="/book/a").exists()


# آزمون‌های اختصاصی ناشران


def get_sitemap_publishers(client):
    response = client.get("/api/v1/seo/sitemap/")
    assert response.status_code == 200

    return [item for item in response.json() if item["kind"] == "publisher"]


def test_sitemap_includes_publisher(client, book):
    publishers = get_sitemap_publishers(client)

    assert {
        "path": f"/publisher/{book.publisher.slug}",
        "lastmod": None,
        "kind": "publisher",
    } in publishers


def test_sitemap_excludes_empty_publisher(client, book):
    empty_publisher = Publisher.objects.create(name="ناشر بدون کتاب")

    paths = {item["path"] for item in get_sitemap_publishers(client)}

    assert f"/publisher/{empty_publisher.slug}" not in paths
    assert f"/publisher/{book.publisher.slug}" in paths


def test_sitemap_excludes_nonindexable_publisher(client, book):
    book.is_indexable = False
    book.save()

    paths = {item["path"] for item in get_sitemap_publishers(client)}

    assert f"/publisher/{book.publisher.slug}" not in paths


def test_sitemap_excludes_inactive_publisher(client, book):
    book.is_active = False
    book.save()

    paths = {item["path"] for item in get_sitemap_publishers(client)}

    assert f"/publisher/{book.publisher.slug}" not in paths


def test_sitemap_publisher_is_unique(client, book):
    Book.objects.create(
        title="کتاب دوم",
        slug="second-book",
        publisher=book.publisher,
        category=book.category,
        is_active=True,
        is_indexable=True,
    )

    paths = [item["path"] for item in get_sitemap_publishers(client)]

    assert paths.count(f"/publisher/{book.publisher.slug}") == 1


def test_publisher_detail_returns_404(client, db):
    response = client.get("/api/v1/publishers/nonexistent-publisher-test/")

    assert response.status_code == 404
