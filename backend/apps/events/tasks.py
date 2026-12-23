from datetime import timedelta

from celery import shared_task
from django.utils import timezone
from django.utils.formats import date_format

from apps.notifications.models import Notification
from apps.notifications.services import notify

from .models import Event, Registration


def when(event: Event) -> str:
    return date_format(timezone.localtime(event.starts_at), "j E, H:i")


def _get(registration_id: int) -> Registration | None:
    return (
        Registration.objects.select_related("event", "user").filter(id=registration_id).first()
    )


@shared_task
def notify_registration(registration_id: int):
    registration = _get(registration_id)
    if registration is None:
        return
    event = registration.event
    if registration.status == Registration.Status.WAITLIST:
        title, text = "Вы в листе ожидания", f"«{event.title}». Напишем, как только освободится место."
    else:
        title, text = "Вы записаны", f"«{event.title}», {when(event)}. {event.location}"
    notify(registration.user, Notification.Kind.EVENT, title, text, f"/events/{event.id}")


@shared_task
def notify_seat_available(registration_id: int):
    registration = _get(registration_id)
    if registration is None:
        return
    event = registration.event
    notify(
        registration.user, Notification.Kind.EVENT, "Место освободилось",
        f"Вы записаны на «{event.title}», {when(event)}.", f"/events/{event.id}",
    )


@shared_task
def remind_upcoming_events():
    """Раз в 10 минут напоминает о событиях ближайших суток. Каждому — один раз."""
    now = timezone.now()
    events = Event.objects.filter(
        starts_at__gt=now, starts_at__lte=now + timedelta(hours=24), reminded_at__isnull=True
    )
    for event in events:
        going = event.registrations.filter(status=Registration.Status.GOING).select_related("user")
        for registration in going:
            notify(
                registration.user, Notification.Kind.EVENT, "Скоро событие",
                f"«{event.title}» начнётся {when(event)}. {event.location}", f"/events/{event.id}",
            )
        event.reminded_at = now
        event.save(update_fields=["reminded_at"])
