from django.contrib import admin
from django.db.models import Count

from .models import Cart, CartItem


class CartItemInline(admin.TabularInline):
    model = CartItem
    fields = ("edition", "qty")
    readonly_fields = fields
    extra = 0
    can_delete = False
    verbose_name = "قلم سبد"
    verbose_name_plural = "کتاب‌های سبد خرید"

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "item_count")
    search_fields = ("user__phone", "items__edition__book__title")
    list_select_related = ("user",)
    ordering = ("-id",)
    fields = ("user",)
    readonly_fields = fields
    inlines = (CartItemInline,)

    def get_queryset(self, request):
        return super().get_queryset(request).annotate(_item_count=Count("items"))

    @admin.display(description="تعداد اقلام", ordering="_item_count")
    def item_count(self, obj):
        return obj._item_count

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
