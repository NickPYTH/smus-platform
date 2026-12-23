from django.conf import settings
from django.db import models
from django.utils import timezone


class PointTransaction(models.Model):
    """Журнал баллов. Сумма по нему и есть счёт участника."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="point_transactions"
    )
    amount = models.IntegerField("Баллы")
    kind = models.CharField("Тип", max_length=20)
    title = models.CharField("За что", max_length=180)
    # Ключ не даёт начислить баллы за одно и то же дважды.
    key = models.CharField(max_length=80)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        verbose_name = "начисление"
        verbose_name_plural = "начисления"
        ordering = ["-created_at", "-id"]
        constraints = [
            models.UniqueConstraint(fields=["user", "key"], name="unique_point_key"),
        ]
        indexes = [models.Index(fields=["user", "created_at"])]


class Achievement(models.Model):
    class Tier(models.TextChoices):
        BRONZE = "bronze", "Бронза"
        SILVER = "silver", "Серебро"
        GOLD = "gold", "Золото"

    code = models.SlugField(unique=True)
    title = models.CharField("Название", max_length=80)
    description = models.CharField("Условие", max_length=200)
    icon = models.CharField("Иконка", max_length=30)
    tier = models.CharField("Уровень", max_length=8, choices=Tier.choices)
    metric = models.CharField("Показатель", max_length=40)
    threshold = models.PositiveIntegerField("Порог")
    bonus = models.PositiveIntegerField("Бонус", default=0)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        verbose_name = "достижение"
        verbose_name_plural = "достижения"
        ordering = ["order"]

    def __str__(self):
        return self.title


class UserAchievement(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="achievements"
    )
    achievement = models.ForeignKey(Achievement, on_delete=models.CASCADE, related_name="owners")
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "achievement"], name="unique_user_achievement"),
        ]
