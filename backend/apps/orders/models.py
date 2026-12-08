import uuid

from django.conf import settings
from django.db import models

from apps.catalog.models import Edition


class Order(models.Model):
    STATUS = [("pending", "pending"), ("paid", "paid"), ("cancelled", "cancelled")]
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="orders"
    )
    code = models.CharField(max_length=32, unique=True, blank=True)
    status = models.CharField(max_length=10, choices=STATUS, default="pending")
    subtotal = models.DecimalField(max_digits=12, decimal_places=0, default=0)
    shipping = models.DecimalField(max_digits=12, decimal_places=0, default=0)
    total = models.DecimalField(max_digits=12, decimal_places=0, default=0)
    address = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.code:
            self.code = uuid.uuid4().hex
        super().save(*args, **kwargs)


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    edition = models.ForeignKey(Edition, on_delete=models.PROTECT)
    title = models.CharField(max_length=300)
    format = models.CharField(max_length=10)
    unit_price = models.DecimalField(max_digits=12, decimal_places=0)
    qty = models.PositiveSmallIntegerField(default=1)
