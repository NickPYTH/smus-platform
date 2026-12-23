"""Инструменты консультанта. Только чтение: записаться на событие может лишь сам участник кнопкой."""

from datetime import datetime

from django.db.models import Q
from django.utils import timezone
from django.utils.formats import date_format

from apps.events.models import Event, Registration
from apps.events.selectors import events_for
from apps.gamification.models import Achievement
from apps.gamification.services import level_for, metrics_for, rank_of, total_points


def human_date(value: datetime) -> str:
    return date_format(timezone.localtime(value), "D, j E в H:i")


def seats_left(event) -> int | None:
    return None if event.capacity is None else max(event.capacity - event.seats_taken, 0)


def search_events(
    user, category: str | None = None, start: datetime | None = None, end: datetime | None = None,
    query: str | None = None, format: str | None = None, only_available: bool = False,
    limit: int = 6,
) -> list[Event]:
    events = events_for(user).filter(starts_at__gt=timezone.now()).order_by("starts_at")
    if category:
        events = events.filter(category__slug=category)
    if start:
        events = events.filter(starts_at__gte=start)
    if end:
        events = events.filter(starts_at__lt=end)
    if format in Event.Format.values:
        events = events.filter(format=format)
    if query:
        events = events.filter(
            Q(title__icontains=query) | Q(summary__icontains=query) | Q(description__icontains=query)
        )
    found = list(events)
    if only_available:
        found = [event for event in found if seats_left(event) != 0]
    return found[:limit]


def recommend_events(user, limit: int = 3) -> list[tuple[Event, str]]:
    """Подбирает события и объясняет выбор: интересы, филиал, близость по времени."""
    interests = set(user.interests.values_list("id", flat=True))
    now = timezone.now()
    scored = []
    for event in search_events(user, only_available=True, limit=100):
        if event.my_status:
            continue
        score, reasons = 0.0, []
        if event.category_id in interests:
            score += 3
            reasons.append(f"вам интересна категория «{event.category.name}»")
        if event.branch_id and event.branch_id == user.branch_id:
            score += 2
            reasons.append("проходит в вашем филиале")
        elif event.branch_id is None:
            score += 1
            reasons.append("открыто для всех филиалов")
        else:
            score -= 2
        score -= (event.starts_at - now).days / 20
        scored.append((score, event, ", ".join(reasons) or "скоро начнётся"))
    scored.sort(key=lambda item: -item[0])
    return [(event, reason) for _, event, reason in scored[:limit]]


def my_registrations(user) -> list[Event]:
    return list(
        events_for(user).filter(
            starts_at__gt=timezone.now(),
            my_status__in=[Registration.Status.GOING, Registration.Status.WAITLIST],
        ).order_by("starts_at")
    )


def my_progress(user) -> dict:
    points = total_points(user)
    metrics = metrics_for(user)
    pending = [
        (metrics[a.metric] / a.threshold, a)
        for a in Achievement.objects.exclude(owners__user=user)
    ]
    pending.sort(key=lambda item: -item[0])
    nearest = pending[0][1] if pending else None
    return {
        "points": points,
        "level": level_for(points),
        "rank": rank_of(user),
        "attended": metrics["attended"],
        "nearest_achievement": nearest and {
            "title": nearest.title,
            "condition": nearest.description,
            "progress": f"{min(metrics[nearest.metric], nearest.threshold)} из {nearest.threshold}",
        },
    }


def describe(event: Event) -> dict:
    """Краткое описание события для языковой модели."""
    return {
        "id": event.id,
        "title": event.title,
        "category": event.category.slug,
        "when": human_date(event.starts_at),
        "where": event.location,
        "format": event.format,
        "branch": event.branch.name if event.branch else "все филиалы",
        "summary": event.summary,
        "seats_left": seats_left(event),
        "points": event.points,
        "my_status": event.my_status,
    }
