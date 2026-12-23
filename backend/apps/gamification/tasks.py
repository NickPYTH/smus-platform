from celery import shared_task
from django.contrib.auth import get_user_model
from django.db import transaction

from apps.notifications.models import Notification
from apps.notifications.services import notify

from .models import Achievement, UserAchievement
from .services import award, leaderboard, metrics_for


@shared_task
def check_achievements(user_id: int):
    """Проверяет условия и выдаёт новые достижения. Полученные раньше не отбирает."""
    user = get_user_model().objects.filter(id=user_id).first()
    if user is None or user.is_organizer:
        return
    metrics = metrics_for(user)
    for achievement in Achievement.objects.exclude(owners__user=user):
        if metrics[achievement.metric] < achievement.threshold:
            continue
        with transaction.atomic():
            _, created = UserAchievement.objects.get_or_create(user=user, achievement=achievement)
            if not created:
                continue
            if achievement.bonus:
                award(
                    user, achievement.bonus, "achievement",
                    f"Достижение «{achievement.title}»", key=f"achievement:{achievement.code}",
                )
            bonus = f" +{achievement.bonus} баллов" if achievement.bonus else ""
            notify(
                user, Notification.Kind.ACHIEVEMENT,
                f"Новое достижение: {achievement.title}",
                f"{achievement.description}.{bonus}", "/achievements",
            )


@shared_task
def snapshot_ranks():
    """Запоминает места раз в неделю, чтобы показывать движение в рейтинге."""
    users = list(leaderboard("all"))
    for position, user in enumerate(users, start=1):
        user.previous_rank = position
    get_user_model().objects.bulk_update(users, ["previous_rank"])
