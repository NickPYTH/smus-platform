from django.db.models import Avg, Count, IntegerField, OuterRef, QuerySet, Subquery
from django.db.models.functions import Coalesce

from .models import Event, Registration, Review


def _count(statuses) -> Coalesce:
    rows = (
        Registration.objects.filter(event=OuterRef("pk"), status__in=statuses)
        .order_by().values("event").annotate(n=Count("id")).values("n")
    )
    return Coalesce(Subquery(rows, output_field=IntegerField()), 0)


def events_for(user) -> QuerySet[Event]:
    """События со счётчиками и статусом записи конкретного пользователя."""
    mine = Registration.objects.filter(event=OuterRef("pk"), user=user).values("status")[:1]
    rating = (
        Review.objects.filter(event=OuterRef("pk"))
        .order_by().values("event").annotate(avg=Avg("rating")).values("avg")
    )
    return Event.objects.select_related("category", "branch").annotate(
        seats_taken=_count(Registration.SEATED),
        waitlist_count=_count([Registration.Status.WAITLIST]),
        rating=Subquery(rating),
        my_status=Subquery(mine),
    )
