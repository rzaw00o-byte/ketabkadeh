from django.contrib import admin

from .models import Order, OrderItem
from .services import advance_shipping


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    fields = ("title", "edition", "format", "unit_price", "qty")
    readonly_fields = fields
    extra = 0
    can_delete = False
    verbose_name = "قلم سفارش"
    verbose_name_plural = "کتاب‌های سفارش"

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("id", "code", "user", "status", "shipping_status", "total", "created_at")
    list_filter = ("status", "shipping_status", "created_at")
    actions = ("mark_shipped", "mark_delivered")
    search_fields = ("code", "user__phone", "items__title")
    list_select_related = ("user",)
    ordering = ("-created_at",)
    date_hierarchy = "created_at"
    fields = (
        "code",
        "user",
        "status",
        "shipping_status",
        "subtotal",
        "shipping",
        "total",
        "address",
        "created_at",
    )
    readonly_fields = fields
    inlines = (OrderItemInline,)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        # Allow bulk shipping actions, but keep individual order forms read-only.
        return obj is None and super().has_change_permission(request, obj)

    @admin.action(description="ثبت ارسال سفارش‌های آماده‌سازی‌شده", permissions=["change"])
    def mark_shipped(self, request, queryset):
        count = advance_shipping(queryset, Order.ShippingStatus.SHIPPED)
        self.message_user(request, f"{count} سفارش ارسال‌شده ثبت شد؛ سایر سفارش‌ها تغییر نکردند.")

    @admin.action(description="ثبت تحویل سفارش‌های ارسال‌شده", permissions=["change"])
    def mark_delivered(self, request, queryset):
        count = advance_shipping(queryset, Order.ShippingStatus.DELIVERED)
        self.message_user(request, f"{count} سفارش تحویل‌شده ثبت شد؛ سایر سفارش‌ها تغییر نکردند.")

    def has_delete_permission(self, request, obj=None):
        return False
