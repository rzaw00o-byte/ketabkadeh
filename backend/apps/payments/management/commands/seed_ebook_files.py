import io
import zipfile
from urllib.parse import urlparse

from django.conf import settings
from django.core.management.base import BaseCommand
from minio import Minio

from apps.catalog.models import Edition


def _epub(title):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("mimetype", "application/epub+zip", compress_type=zipfile.ZIP_STORED)
        z.writestr(
            "META-INF/container.xml",
            '<?xml version="1.0"?>'
            '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">'
            '<rootfiles><rootfile full-path="OEBPS/content.opf" '
            'media-type="application/oebps-package+xml"/></rootfiles></container>',
        )
        z.writestr(
            "OEBPS/content.opf",
            '<?xml version="1.0"?>'
            '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">'
            '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">'
            '<dc:identifier id="id">urn:uuid:demo</dc:identifier>'
            "<dc:title>" + title + "</dc:title><dc:language>fa</dc:language></metadata>"
            '<manifest><item id="c" href="c.xhtml" media-type="application/xhtml+xml"/></manifest>'
            '<spine><itemref idref="c"/></spine></package>',
        )
        z.writestr(
            "OEBPS/c.xhtml",
            '<?xml version="1.0"?>'
            '<html xmlns="http://www.w3.org/1999/xhtml" dir="rtl"><head><title>'
            + title
            + "</title></head><body><p>"
            + title
            + " - demo file</p></body></html>",
        )
    return buf.getvalue()


class Command(BaseCommand):
    help = "Upload placeholder EPUB files for ebook editions to MinIO."

    def handle(self, *args, **options):
        ep = urlparse(settings.AWS_S3_ENDPOINT_URL)
        client = Minio(
            ep.netloc,
            access_key=settings.AWS_ACCESS_KEY_ID,
            secret_key=settings.AWS_SECRET_ACCESS_KEY,
            secure=ep.scheme == "https",
        )
        bucket = settings.AWS_STORAGE_BUCKET_NAME
        if not client.bucket_exists(bucket):
            client.make_bucket(bucket)
        n = 0
        for ed in Edition.objects.filter(format="ebook").exclude(file_key=""):
            data = _epub(ed.book.title)
            client.put_object(
                bucket,
                ed.file_key,
                io.BytesIO(data),
                length=len(data),
                content_type="application/epub+zip",
            )
            n += 1
        self.stdout.write(self.style.SUCCESS(f"uploaded {n} ebook files"))
