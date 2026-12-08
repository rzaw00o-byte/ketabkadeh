from django.contrib import admin

from .models import Order, OrderItem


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
    list_display = ("id", "code", "user", "status", "total", "created_at")
    list_filter = ("status", "created_at")
    search_fields = ("code", "user__phone", "items__title")
    list_select_related = ("user",)
    ordering = ("-created_at",)
    date_hierarchy = "created_at"
    fields = ("code", "user", "status", "subtotal", "shipping", "total", "address", "created_at")
    readonly_fields = fields
    inlines = (OrderItemInline,)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
