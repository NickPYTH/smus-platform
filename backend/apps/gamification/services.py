from collections import Counter
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db.models import Q, QuerySet, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone

from .models import PointTransaction

LEVELS = [
    (0, "Новичок"),
    (100, "Участник"),
    (300, "Активист"),
    (600, "Лидер"),
    (1000, "Амбассадор"),
    (1600, "Легенда СМУС"),
]

PERIODS = {"month": 30, "half": 182, "all": None}


def total_points(user) -> int:
    return PointTransaction.objects.filter(user=user).aggregate(s=Sum("amount"))["s"] or 0


def level_for(points: int) -> dict:
    index = max(i for i, (floor, _) in enumerate(LEVELS) if points >= floor or i == 0)
    floor, title = LEVELS[index]
    next_level = LEVELS[index + 1] if index + 1 < len(LEVELS) else None
    if next_level is None:
        progress = 100
    else:
        progress = round((points - floor) / (next_level[0] - floor) * 100)
    return {
        "number": index + 1,
        "title": title,
        "floor": floor,
        "next_title": next_level[1] if next_level else None,
        "next_points": next_level[0] if next_level else None,
        "progress": progress,
    }


def award(user, amount: int, kind: str, title: str, key: str, created_at=None) -> bool:
    """Начисляет баллы один раз на ключ. Возвращает True, если начислил сейчас."""
    _, created = PointTransaction.objects.get_or_create(
        user=user, key=key,
        defaults={
            "amount": amount, "kind": kind, "title": title,
            "created_at": created_at or timezone.now(),
        },
    )
    return created


def revoke(user, key: str) -> None:
    PointTransaction.objects.filter(user=user, key=key).delete()


def leaderboard(period: str = "all", branch_id: int | None = None) -> QuerySet:
    """Участники по убыванию баллов. Организаторы в рейтинге не участвуют."""
    User = get_user_model()
    days = PERIODS.get(period)
    condition = Q()
    if days:
        condition = Q(point_transactions__created_at__gte=timezone.now() - timedelta(days=days))
    queryset = User.objects.filter(is_active=True, role=User.Role.MEMBER).select_related("branch")
    if branch_id:
        queryset = queryset.filter(branch_id=branch_id)
    return queryset.annotate(
        score=Coalesce(Sum("point_transactions__amount", filter=condition), 0)
    ).order_by("-score", "name", "id")


def rank_of(user, period: str = "all") -> int | None:
    ids = list(leaderboard(period).values_list("id", flat=True))
    return ids.index(user.id) + 1 if user.id in ids else None


def metrics_for(user) -> Counter:
    """Показатели, по которым выдаются достижения."""
    from apps.events.models import Registration, Review

    statuses = Registration.Status
    attended = list(
        Registration.objects.filter(user=user, status=statuses.ATTENDED)
        .values_list("event__category__slug", "event__format")
    )
    metrics = Counter()
    metrics["registered"] = Registration.objects.filter(user=user).count()
    metrics["attended"] = len(attended)
    metrics["attended_online"] = sum(1 for _, fmt in attended if fmt == "online")
    metrics["categories"] = len({slug for slug, _ in attended})
    for slug, _ in attended:
        metrics[f"attended:{slug}"] += 1
    metrics["reviews"] = Review.objects.filter(user=user).count()
    metrics["profile"] = int(bool(user.onboarded and user.branch_id and user.about))
    metrics["questions"] = user.chat_messages.filter(role="user").count()
    metrics["points"] = total_points(user)
    return metrics
