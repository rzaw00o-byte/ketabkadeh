from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("reviews", "0001_initial")]

    operations = [
        # Preserve visibility of reviews published before moderation was introduced.
        migrations.AddField(
            model_name="review",
            name="is_approved",
            field=models.BooleanField(default=True, verbose_name="تأیید شده"),
        ),
        migrations.AlterField(
            model_name="review",
            name="is_approved",
            field=models.BooleanField(default=False, verbose_name="تأیید شده"),
        ),
    ]
