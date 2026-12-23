from django.contrib import admin

from .models import Event, Registration, Review


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ["title", "category", "branch", "starts_at", "capacity", "points"]
    list_filter = ["category", "branch", "format"]
    search_fields = ["title", "summary"]


@admin.register(Registration)
class RegistrationAdmin(admin.ModelAdmin):
    list_display = ["user", "event", "status", "created_at"]
    list_filter = ["status"]
    raw_id_fields = ["user", "event"]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ["user", "event", "rating", "created_at"]
    raw_id_fields = ["user", "event"]
