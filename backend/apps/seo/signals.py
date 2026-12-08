from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver

from apps.catalog.models import Author, Book, Category

from .models import SlugRedirect, record_redirect


@receiver(pre_save, sender=Book)
@receiver(pre_save, sender=Author)
@receiver(pre_save, sender=Category)
def capture_old_paths(sender, instance, raw=False, **kwargs):
    instance._seo_old_paths = {}
    if raw or not instance.pk:
        return
    old = sender.objects.filter(pk=instance.pk).first()
    if old is None:
        return
    if sender is not Category:
        instance._seo_old_paths = {old.pk: f"/{sender.PATH_PREFIX}/{old.slug}"}
        return
    # با تغییر والد یا اسلاگ یک دسته، مسیر همهٔ فرزندان هم عوض می‌شود.
    if old.slug == instance.slug and old.parent_id == instance.parent_id:
        return
    paths = {old.pk: old.path}
    frontier = [old.pk]
    while frontier:
        children = list(Category.objects.filter(parent_id__in=frontier))
        frontier = []
        for child in children:
            if child.pk not in paths:
                paths[child.pk] = f"{paths[child.parent_id]}/{child.slug}"
                frontier.append(child.pk)
    instance._seo_old_paths = paths


@receiver(post_save, sender=Book)
@receiver(post_save, sender=Author)
@receiver(post_save, sender=Category)
def save_redirects(sender, instance, raw=False, **kwargs):
    if raw:
        return
    old_paths = getattr(instance, "_seo_old_paths", {})
    if sender is Category:
        if not old_paths:
            SlugRedirect.objects.filter(old_path=instance.path).delete()
            return
        for category in Category.objects.filter(pk__in=old_paths):
            new_path = category.path
            SlugRedirect.objects.filter(old_path=new_path).delete()
            record_redirect(old_paths[category.pk], new_path)
        return
    # استفاده از مقدار ذخیره‌شده، حتی هنگام save(update_fields=...).
    slug = sender.objects.values_list("slug", flat=True).get(pk=instance.pk)
    new_path = f"/{sender.PATH_PREFIX}/{slug}"
    SlugRedirect.objects.filter(old_path=new_path).delete()
    old_path = old_paths.get(instance.pk)
    if old_path:
        record_redirect(old_path, new_path)
