from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.core.permissions import IsOrganizer

from . import services
from .models import Event
from .selectors import events_for
from .serializers import (
    AttendanceSerializer,
    EventSerializer,
    ParticipantSerializer,
    ReviewSerializer,
)

MEMBER_ACTIONS = {"list", "retrieve", "register", "cancel", "reviews"}


class EventViewSet(viewsets.ModelViewSet):
    serializer_class = EventSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_permissions(self):
        return [IsAuthenticated() if self.action in MEMBER_ACTIONS else IsOrganizer()]

    def get_queryset(self):
        queryset = events_for(self.request.user)
        if self.action != "list":
            return queryset

        params = self.request.query_params
        now = timezone.now()
        if params.get("period") == "past":
            queryset = queryset.filter(starts_at__lte=now).order_by("-starts_at")
        elif params.get("period") != "all":
            queryset = queryset.filter(starts_at__gt=now)
        if slug := params.get("category"):
            queryset = queryset.filter(category__slug=slug)
        if params.get("mine") == "1":
            queryset = queryset.filter(my_status__isnull=False)
        if search := params.get("search", "").strip():
            queryset = queryset.filter(
                Q(title__icontains=search) | Q(summary__icontains=search)
                | Q(description__icontains=search) | Q(location__icontains=search)
            )
        return queryset

    def _fresh(self, event_id) -> Response:
        return Response(self.get_serializer(self.get_queryset().get(pk=event_id)).data)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = serializer.save(created_by=request.user)
        response = self._fresh(event.pk)
        response.status_code = status.HTTP_201_CREATED
        return response

    def partial_update(self, request, *args, **kwargs):
        event = self.get_object()
        serializer = self.get_serializer(event, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            Event.objects.select_for_update().get(pk=event.pk)
            moved = serializer.validated_data.get("starts_at", event.starts_at) != event.starts_at
            event = serializer.save(**({"reminded_at": None} if moved else {}))
            if not event.has_started:
                services.promote_waitlist(event)  # мест могло стать больше
        return self._fresh(event.pk)

    @action(detail=True, methods=["post"])
    def register(self, request, pk=None):
        event = self.get_object()
        services.register(request.user, event.pk)
        return self._fresh(event.pk)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        event = self.get_object()
        services.cancel(request.user, event.pk)
        return self._fresh(event.pk)

    @action(detail=True, methods=["get", "post"])
    def reviews(self, request, pk=None):
        event = self.get_object()
        if request.method == "POST":
            serializer = ReviewSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            review = services.leave_review(
                request.user, event, serializer.validated_data["rating"],
                serializer.validated_data.get("text", ""),
            )
            return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)
        reviews = event.reviews.select_related("user__branch")
        return Response(ReviewSerializer(reviews, many=True).data)

    @action(detail=True, methods=["get"])
    def participants(self, request, pk=None):
        event = self.get_object()
        registrations = event.registrations.select_related("user__branch").order_by("user__name")
        return Response(ParticipantSerializer(registrations, many=True).data)

    @action(detail=True, methods=["post"])
    def attendance(self, request, pk=None):
        event = self.get_object()
        serializer = AttendanceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = services.set_attendance(
            event.pk, serializer.validated_data["registration_ids"],
            serializer.validated_data["status"],
        )
        return Response({"updated": updated})
