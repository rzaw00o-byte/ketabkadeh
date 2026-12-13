from django.db.models import F

from apps.catalog.models import Edition
from apps.payments.models import Payment

from .models import Order, OrderItem


def cancel_locked_order(order):
    """Caller holds the order row lock inside an atomic transaction."""
    if order.status != "pending":
        return
    for item in order.items.filter(format="print").order_by("edition_id"):
        Edition.objects.filter(pk=item.edition_id).update(stock=F("stock") + item.qty)
    Payment.objects.filter(order=order, status="pending").update(status="nok")
    order.status = "cancelled"
    order.save(update_fields=["status"])


def advance_shipping(queryset, target):
    """Advance paid print orders by exactly one step; never alter payment state."""
    previous = {
        Order.ShippingStatus.SHIPPED: Order.ShippingStatus.PREPARING,
        Order.ShippingStatus.DELIVERED: Order.ShippingStatus.SHIPPED,
    }.get(target)
    if previous is None:
        return 0
    print_orders = OrderItem.objects.filter(format="print").values("order_id")
    return queryset.filter(
        status="paid", shipping_status=previous, pk__in=print_orders
    ).update(shipping_status=target)
