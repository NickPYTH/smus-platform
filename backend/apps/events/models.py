from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone


class Event(models.Model):
    class Format(models.TextChoices):
        OFFLINE = "offline", "Очно"
        ONLINE = "online", "Онлайн"

    title = models.CharField("Название", max_length=140)
    summary = models.CharField("Коротко", max_length=220)
    description = models.TextField("Описание")
    program = models.JSONField("Программа", default=list, blank=True)
    cover = models.ImageField("Обложка", upload_to="covers/", blank=True)
    category = models.ForeignKey(
        "core.Category", verbose_name="Категория", on_delete=models.PROTECT, related_name="events"
    )
    branch = models.ForeignKey(
        "core.Branch", verbose_name="Филиал", null=True, blank=True,
        on_delete=models.SET_NULL, related_name="events",
        help_text="Пусто — событие для всех филиалов",
    )
    format = models.CharField("Формат", max_length=8, choices=Format.choices, default=Format.OFFLINE)
    location = models.CharField("Место или ссылка", max_length=200)
    starts_at = models.DateTimeField("Начало")
    ends_at = models.DateTimeField("Окончание")
    capacity = models.PositiveIntegerField("Мест", null=True, blank=True)
    points = models.PositiveIntegerField("Баллы за участие", default=50)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL,
        related_name="created_events",
    )
    reminded_at = models.DateTimeField(null=True, blank=True, editable=False)

    class Meta:
        verbose_name = "событие"
        verbose_name_plural = "события"
        ordering = ["starts_at"]
        indexes = [models.Index(fields=["starts_at"])]

    def __str__(self):
        return self.title

    @property
    def has_started(self) -> bool:
        return self.starts_at <= timezone.now()


class Registration(models.Model):
    class Status(models.TextChoices):
        GOING = "going", "Записан"
        WAITLIST = "waitlist", "Лист ожидания"
        ATTENDED = "attended", "Посетил"
        MISSED = "missed", "Не пришёл"

    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="registrations")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="registrations"
    )
    status = models.CharField(max_length=10, choices=Status.choices)
    created_at = models.DateTimeField(default=timezone.now)

    # Статусы, которые занимают место на событии.
    SEATED = [Status.GOING, Status.ATTENDED, Status.MISSED]

    class Meta:
        verbose_name = "запись"
        verbose_name_plural = "записи"
        ordering = ["created_at"]
        constraints = [
            models.UniqueConstraint(fields=["event", "user"], name="unique_registration"),
        ]

    def __str__(self):
        return f"{self.user} → {self.event} ({self.get_status_display()})"


class Review(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="reviews")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews"
    )
    rating = models.PositiveSmallIntegerField(
        "Оценка", validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    text = models.CharField("Отзыв", max_length=600, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        verbose_name = "отзыв"
        verbose_name_plural = "отзывы"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["event", "user"], name="unique_review"),
        ]
