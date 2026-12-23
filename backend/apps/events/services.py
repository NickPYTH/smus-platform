"""Правила записи на события. Вся логика мест и баллов собрана здесь."""

from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.gamification.services import award, revoke
from apps.gamification.tasks import check_achievements

from .models import Event, Registration, Review
from .tasks import notify_registration, notify_seat_available

Status = Registration.Status


def _lock_event(event_id: int) -> Event:
    # Блокировка строки не даёт двум людям занять последнее место одновременно.
    return Event.objects.select_for_update().get(pk=event_id)


def _seats_taken(event: Event) -> int:
    return event.registrations.filter(status__in=Registration.SEATED).count()


@transaction.atomic
def register(user, event_id: int) -> Registration:
    event = _lock_event(event_id)
    if event.has_started:
        raise ValidationError({"detail": "Событие уже началось, запись закрыта."})

    existing = event.registrations.filter(user=user).first()
    if existing:
        return existing

    is_full = event.capacity is not None and _seats_taken(event) >= event.capacity
    registration = Registration.objects.create(
        event=event, user=user, status=Status.WAITLIST if is_full else Status.GOING
    )
    transaction.on_commit(lambda: notify_registration.delay(registration.id))
    transaction.on_commit(lambda: check_achievements.delay(user.id))
    return registration


@transaction.atomic
def cancel(user, event_id: int) -> None:
    event = _lock_event(event_id)
    if event.has_started:
        raise ValidationError({"detail": "Событие уже началось, отменить запись нельзя."})
    event.registrations.filter(user=user, status__in=[Status.GOING, Status.WAITLIST]).delete()
    promote_waitlist(event)


def promote_waitlist(event: Event) -> None:
    """Переводит людей из листа ожидания на свободные места. Вызывать под блокировкой."""
    waiting = event.registrations.filter(status=Status.WAITLIST).order_by("created_at")
    if event.capacity is not None:
        waiting = waiting[: max(event.capacity - _seats_taken(event), 0)]
    for registration in list(waiting):
        registration.status = Status.GOING
        registration.save(update_fields=["status"])
        transaction.on_commit(lambda rid=registration.id: notify_seat_available.delay(rid))


@transaction.atomic
def set_attendance(event_id: int, registration_ids: list[int], status: str) -> int:
    """Отмечает явку и сразу начисляет или снимает баллы. Повторный вызов безопасен."""
    event = _lock_event(event_id)
    registrations = event.registrations.filter(id__in=registration_ids).select_related("user")
    updated = 0
    for registration in registrations:
        registration.status = status
        registration.save(update_fields=["status"])
        key = f"attendance:{event.id}"
        if status == Status.ATTENDED:
            award(registration.user, event.points, "attendance", event.title, key=key)
        else:
            revoke(registration.user, key)
        transaction.on_commit(lambda uid=registration.user_id: check_achievements.delay(uid))
        updated += 1
    return updated


@transaction.atomic
def leave_review(user, event: Event, rating: int, text: str) -> Review:
    attended = event.registrations.filter(user=user, status=Status.ATTENDED).exists()
    if not attended:
        raise ValidationError({"detail": "Отзыв можно оставить после посещения события."})
    review, _ = Review.objects.update_or_create(
        event=event, user=user, defaults={"rating": rating, "text": text}
    )
    award(user, 10, "review", f"Отзыв: {event.title}", key=f"review:{event.id}")
    transaction.on_commit(lambda: check_achievements.delay(user.id))
    return review
