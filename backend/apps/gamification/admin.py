from django.contrib import admin

from .models import Achievement, PointTransaction


@admin.register(Achievement)
class AchievementAdmin(admin.ModelAdmin):
    list_display = ["title", "tier", "metric", "threshold", "bonus"]


@admin.register(PointTransaction)
class PointTransactionAdmin(admin.ModelAdmin):
    list_display = ["user", "amount", "title", "created_at"]
    list_filter = ["kind"]
    raw_id_fields = ["user"]
