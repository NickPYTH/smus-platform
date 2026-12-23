from django.conf import settings
from django.db import models
from django.utils import timezone


class ChatMessage(models.Model):
    class Role(models.TextChoices):
        USER = "user", "Участник"
        ASSISTANT = "assistant", "Консультант"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="chat_messages"
    )
    role = models.CharField(max_length=10, choices=Role.choices)
    content = models.TextField()
    # События, карточки которых показаны под ответом.
    event_ids = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        verbose_name = "сообщение консультанту"
        verbose_name_plural = "сообщения консультанту"
        ordering = ["id"]
