import uuid

from django.db import models

from apps.catalog.models import Edition
from apps.orders.models import Order


class Payment(models.Model):
    STATUS = [("pending", "pending"), ("ok", "ok"), ("nok", "nok")]
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name="payment")
    authority = models.CharField(max_length=32, unique=True, blank=True)
    amount = models.DecimalField(max_digits=12, decimal_places=0, default=0)
    status = models.CharField(max_length=10, choices=STATUS, default="pending")

    def save(self, *args, **kwargs):
        if not self.authority:
            self.authority = uuid.uuid4().hex
        super().save(*args, **kwargs)


class DownloadGrant(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="grants")
    edition = models.ForeignKey(Edition, on_delete=models.CASCADE)
    token = models.CharField(max_length=32, unique=True, blank=True)
    expires_at = models.DateTimeField()
    max_downloads = models.PositiveSmallIntegerField(default=3)
    used = models.PositiveSmallIntegerField(default=0)

    def save(self, *args, **kwargs):
        if not self.token:
            self.token = uuid.uuid4().hex
        super().save(*args, **kwargs)
