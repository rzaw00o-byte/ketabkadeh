from django.contrib import admin

from .models import DownloadGrant, Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("id", "order_code", "status", "amount")
    list_filter = ("status",)
    search_fields = ("order__code", "order__user__phone", "authority")
    list_select_related = ("order",)
    ordering = ("-id",)
    fields = ("order", "order_code", "authority", "status", "amount")
    readonly_fields = fields

    @admin.display(description="کد سفارش", ordering="order__code")
    def order_code(self, obj):
        return obj.order.code

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(DownloadGrant)
class DownloadGrantAdmin(admin.ModelAdmin):
    list_display = ("id", "order_code", "edition", "expires_at", "used", "max_downloads")
    list_filter = ("expires_at",)
    search_fields = ("order__code", "order__user__phone", "edition__book__title")
    list_select_related = ("order", "edition__book")
    ordering = ("-id",)
    fields = ("order", "order_code", "edition", "expires_at", "used", "max_downloads")
    readonly_fields = fields

    @admin.display(description="کد سفارش", ordering="order__code")
    def order_code(self, obj):
        return obj.order.code

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
