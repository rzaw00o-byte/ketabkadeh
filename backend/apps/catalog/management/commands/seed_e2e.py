"""Create synthetic browser-test data; never run against the normal local database."""

import io
import os
import zipfile

from django.conf import settings
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.catalog.models import Author, Book, BookAuthor, Category, Edition, Publisher
from apps.seo.models import record_redirect


class Command(BaseCommand):
    help = "Create disposable E2E catalog and private EPUB fixture"

    @transaction.atomic
    def handle(self, *args, **options):
        database = settings.DATABASES["default"]["NAME"]
        if (
            not settings.DEBUG
            or not settings.PAYMENT_SANDBOX_ENABLED
            or os.environ.get("E2E_FIXTURES") != "1"
            or not (
                database == "ketabkadeh_e2e"
                or (database == "ketabkadeh" and os.environ.get("GITHUB_ACTIONS") == "true")
            )
        ):
            raise CommandError("E2E fixtures require an isolated test database.")

        category, _ = Category.objects.get_or_create(
            slug="e2e-category", defaults={"name": "آزمون"}
        )
        publisher, _ = Publisher.objects.get_or_create(
            slug="e2e-publisher", defaults={"name": "ناشر آزمایشی"}
        )
        author, _ = Author.objects.get_or_create(
            slug="e2e-author", defaults={"name": "نویسنده آزمایشی"}
        )
        book, _ = Book.objects.update_or_create(
            slug="e2e-book",
            defaults={
                "title": "کتاب آزمایشی مرورگر",
                "category": category,
                "publisher": publisher,
                "description": "محتوای ساختگی مخصوص آزمون سرتاسری",
            },
        )
        record_redirect("/book/e2e-old-book", "/book/e2e-book")
        BookAuthor.objects.get_or_create(book=book, author=author, role="author")
        Edition.objects.update_or_create(
            book=book, format=Edition.Format.PRINT, defaults={"price": 100000, "stock": 100}
        )
        key = "ebooks/e2e-fixture.epub"
        Edition.objects.update_or_create(
            book=book, format=Edition.Format.EBOOK, defaults={"price": 50000, "file_key": key}
        )
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w") as archive:
            archive.writestr("mimetype", "application/epub+zip", zipfile.ZIP_STORED)
            archive.writestr(
                "META-INF/container.xml",
                '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">'
                '<rootfiles><rootfile full-path="book.opf" '
                'media-type="application/oebps-package+xml"/></rootfiles></container>',
            )
            archive.writestr(
                "book.opf",
                '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" '
                'unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">'
                '<dc:identifier id="id">e2e-fixture</dc:identifier><dc:title>E2E fixture</dc:title>'
                '<dc:language>en</dc:language><meta property="dcterms:modified">'
                "2026-01-01T00:00:00Z</meta></metadata><manifest>"
                '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" '
                'properties="nav"/></manifest><spine><itemref idref="nav"/></spine></package>',
            )
            archive.writestr(
                "nav.xhtml",
                '<html xmlns="http://www.w3.org/1999/xhtml" '
                'xmlns:epub="http://www.idpf.org/2007/ops"><head><title>E2E</title></head>'
                '<body><nav epub:type="toc"><ol><li><a href="#fixture">Fixture</a></li>'
                '</ol></nav><p id="fixture">Ketabkadeh E2E fixture</p></body></html>',
            )
        # Upload directly to S3 so the test exercises the real signed download.
        default_storage.connection.meta.client.put_object(
            Bucket=settings.AWS_STORAGE_BUCKET_NAME,
            Key=key,
            Body=buffer.getvalue(),
            ContentType="application/epub+zip",
            ContentDisposition='attachment; filename="e2e-fixture.epub"',
        )
        self.stdout.write(self.style.SUCCESS("E2E fixture ready."))
