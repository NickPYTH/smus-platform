from django.contrib import admin

from .models import User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ["name", "nickname", "email", "role", "branch", "is_active"]
    list_filter = ["role", "branch"]
    search_fields = ["name", "nickname", "email"]
    exclude = ["password", "groups", "user_permissions"]
    readonly_fields = ["last_login", "date_joined"]
