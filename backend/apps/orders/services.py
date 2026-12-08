from django.db.models import F

from apps.catalog.models import Edition
from apps.payments.models import Payment


def cancel_locked_order(order):
    """Caller holds the order row lock inside an atomic transaction."""
    if order.status != "pending":
        return
    for item in order.items.filter(format="print").order_by("edition_id"):
        Edition.objects.filter(pk=item.edition_id).update(stock=F("stock") + item.qty)
    Payment.objects.filter(order=order, status="pending").update(status="nok")
    order.status = "cancelled"
    order.save(update_fields=["status"])
