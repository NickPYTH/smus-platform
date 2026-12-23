from celery import shared_task

from apps.notifications.models import Notification
from apps.notifications.services import notify

from .models import User


@shared_task
def send_welcome(user_id: int):
    user = User.objects.filter(id=user_id).first()
    if user is None:
        return
    notify(
        user,
        Notification.Kind.SYSTEM,
        "Добро пожаловать в СМУС!",
        "Загляните в афишу и запишитесь на первое событие.",
        "/events",
    )
