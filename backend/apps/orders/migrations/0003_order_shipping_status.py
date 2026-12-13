from django.db import migrations, models


def initialize_shipping(apps, schema_editor):
    Order = apps.get_model("orders", "Order")
    OrderItem = apps.get_model("orders", "OrderItem")
    alias = schema_editor.connection.alias
    print_orders = OrderItem.objects.using(alias).filter(format="print").values("order_id")
    Order.objects.using(alias).filter(status="paid", pk__in=print_orders).update(
        shipping_status="preparing"
    )


class Migration(migrations.Migration):
    dependencies = [("orders", "0002_order_address")]
    operations = [
        migrations.AddField(
            model_name="order",
            name="shipping_status",
            field=models.CharField(
                choices=[
                    ("not_started", "شروع نشده / بدون ارسال"),
                    ("preparing", "در حال آماده‌سازی"),
                    ("shipped", "ارسال‌شده"),
                    ("delivered", "تحویل‌شده"),
                ],
                default="not_started",
                max_length=12,
            ),
        ),
        migrations.RunPython(initialize_shipping, migrations.RunPython.noop),
    ]
