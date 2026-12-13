from django.contrib import admin

from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("book", "user", "rating", "is_approved", "created_at")
    list_filter = ("is_approved", "rating", "created_at")
    search_fields = ("book__title", "user__phone", "comment")
    list_select_related = ("book", "user")
    readonly_fields = ("book", "user", "rating", "comment", "created_at")
    actions = ("approve_reviews", "unpublish_reviews")

    def has_add_permission(self, request):
        return False

    @admin.action(description="تأیید و انتشار نظرات انتخاب‌شده", permissions=["change"])
    def approve_reviews(self, request, queryset):
        count = queryset.filter(is_approved=False).update(is_approved=True)
        self.message_user(request, f"{count} نظر تأیید شد.")

    @admin.action(description="عدم تأیید و عدم نمایش نظرات انتخاب‌شده", permissions=["change"])
    def unpublish_reviews(self, request, queryset):
        count = queryset.filter(is_approved=True).update(is_approved=False)
        self.message_user(request, f"{count} نظر از نمایش عمومی خارج شد.")
