from django.contrib import admin

from .models import Branch, Category, News

admin.site.register(Branch)
admin.site.register(Category)
admin.site.register(News)
