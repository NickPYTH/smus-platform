from django.db import models
from django.utils import timezone


class Branch(models.Model):
    name = models.CharField("Название", max_length=120, unique=True)
    city = models.CharField("Город", max_length=80)

    class Meta:
        verbose_name = "филиал"
        verbose_name_plural = "филиалы"
        ordering = ["name"]

    def __str__(self):
        return self.name


class Category(models.Model):
    slug = models.SlugField(unique=True)
    name = models.CharField("Название", max_length=60)
    color = models.CharField("Цвет", max_length=7)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        verbose_name = "категория"
        verbose_name_plural = "категории"
        ordering = ["order"]

    def __str__(self):
        return self.name


class News(models.Model):
    title = models.CharField("Заголовок", max_length=160)
    text = models.TextField("Текст")
    published_at = models.DateTimeField("Опубликовано", default=timezone.now)

    class Meta:
        verbose_name = "новость"
        verbose_name_plural = "новости"
        ordering = ["-published_at"]

    def __str__(self):
        return self.title
