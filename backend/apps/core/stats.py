from datetime import timedelta

from django.db.models import Avg, Count, Q
from django.db.models.functions import TruncMonth
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.events.models import Event, Registration, Review
from apps.users.models import User

from .models import Branch, Category
from .permissions import IsOrganizer

Status = Registration.Status


def percent(part: int, whole: int) -> int | None:
    return round(part / whole * 100) if whole else None


class DashboardView(APIView):
    permission_classes = [IsOrganizer]

    def get(self, request):
        now = timezone.now()
        members = User.objects.filter(role=User.Role.MEMBER, is_active=True)
        registrations = Registration.objects.filter(user__in=members)
        # Явка считается только там, где организатор уже отметил участников.
        marked = registrations.filter(status__in=[Status.ATTENDED, Status.MISSED])
        attended = marked.filter(status=Status.ATTENDED)
        active_since = now - timedelta(days=30)

        months = (
            registrations.filter(event__starts_at__lte=now, event__starts_at__gte=now - timedelta(days=182))
            .exclude(status=Status.WAITLIST)
            .annotate(month=TruncMonth("event__starts_at"))
            .values("month").order_by("month")
            .annotate(registered=Count("id"), attended=Count("id", filter=Q(status=Status.ATTENDED)))
        )
        active_ids = set(
            attended.filter(event__starts_at__gte=active_since).values_list("user_id", flat=True)
        )
        branches = []
        for branch in Branch.objects.all():
            ids = set(members.filter(branch=branch).values_list("id", flat=True))
            branch_marked = marked.filter(user_id__in=ids)
            branches.append({
                "id": branch.id,
                "name": branch.name,
                "members": len(ids),
                "active": len(ids & active_ids),
                "attendance": percent(
                    branch_marked.filter(status=Status.ATTENDED).count(), branch_marked.count()
                ),
            })
        categories = [
            {
                "slug": category.slug, "name": category.name, "color": category.color,
                "attended": attended.filter(event__category=category).count(),
            }
            for category in Category.objects.all()
        ]
        return Response({
            "members": members.count(),
            "new_members": members.filter(date_joined__gte=active_since).count(),
            "active_members": len(active_ids),
            "upcoming_events": Event.objects.filter(starts_at__gt=now).count(),
            "upcoming_registrations": registrations.filter(
                event__starts_at__gt=now, status=Status.GOING
            ).count(),
            "attended": attended.count(),
            "attendance": percent(attended.count(), marked.count()),
            "rating": Review.objects.aggregate(value=Avg("rating"))["value"],
            "unmarked_events": Event.objects.filter(
                starts_at__lte=now, registrations__status=Status.GOING
            ).distinct().count(),
            "months": list(months),
            "branches": branches,
            "categories": categories,
        })
