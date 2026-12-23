import json

from rest_framework import serializers

from apps.core.fields import RelativeImageField
from apps.core.models import Branch, Category
from apps.core.serializers import BranchSerializer, CategorySerializer
from apps.users.serializers import UserBriefSerializer

from .models import Event, Registration, Review


class ProgramField(serializers.JSONField):
    """Программа приходит строкой JSON, когда форма отправляется вместе с обложкой."""

    def to_internal_value(self, data):
        if isinstance(data, str):
            try:
                data = json.loads(data)
            except ValueError as error:
                raise serializers.ValidationError("Некорректная программа.") from error
        if not isinstance(data, list):
            raise serializers.ValidationError("Программа должна быть списком.")
        items = []
        for item in data:
            if not isinstance(item, dict):
                raise serializers.ValidationError("Некорректный пункт программы.")
            title = str(item.get("title") or "").strip()[:200]
            if title:
                items.append({"time": str(item.get("time") or "")[:5], "title": title})
        return items


class EventSerializer(serializers.ModelSerializer):
    cover = RelativeImageField(required=False, allow_null=True)
    category = CategorySerializer(read_only=True)
    branch = BranchSerializer(read_only=True)
    program = ProgramField(required=False)
    category_id = serializers.PrimaryKeyRelatedField(
        source="category", queryset=Category.objects.all(), write_only=True
    )
    branch_id = serializers.PrimaryKeyRelatedField(
        source="branch", queryset=Branch.objects.all(), write_only=True,
        required=False, allow_null=True,
    )
    seats_taken = serializers.IntegerField(read_only=True)
    waitlist_count = serializers.IntegerField(read_only=True)
    rating = serializers.FloatField(read_only=True)
    my_status = serializers.CharField(read_only=True)
    is_past = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = [
            "id", "title", "summary", "description", "program", "cover", "category", "branch",
            "category_id", "branch_id", "format", "location", "starts_at", "ends_at",
            "capacity", "points", "seats_taken", "waitlist_count", "rating", "my_status", "is_past",
        ]

    def to_internal_value(self, data):
        # Форма с обложкой отправляет multipart, где пустое поле приходит строкой.
        if hasattr(data, "dict"):
            data = data.dict()
            for name in ("branch_id", "capacity"):
                if data.get(name) == "":
                    data[name] = None
        return super().to_internal_value(data)

    def get_is_past(self, event):
        return event.has_started

    def validate_points(self, value):
        if value > 500:
            raise serializers.ValidationError("Не больше 500 баллов за событие.")
        return value

    def validate_capacity(self, value):
        if value == 0:
            raise serializers.ValidationError("Укажите хотя бы одно место или оставьте поле пустым.")
        return value

    def validate(self, attrs):
        starts = attrs.get("starts_at", getattr(self.instance, "starts_at", None))
        ends = attrs.get("ends_at", getattr(self.instance, "ends_at", None))
        if starts and ends and ends <= starts:
            raise serializers.ValidationError({"ends_at": "Окончание должно быть позже начала."})
        return attrs


class ReviewSerializer(serializers.ModelSerializer):
    user = UserBriefSerializer(read_only=True)

    class Meta:
        model = Review
        fields = ["id", "user", "rating", "text", "created_at"]
        read_only_fields = ["id", "created_at"]


class ParticipantSerializer(serializers.ModelSerializer):
    user = UserBriefSerializer(read_only=True)

    class Meta:
        model = Registration
        fields = ["id", "user", "status", "created_at"]


class AttendanceSerializer(serializers.Serializer):
    registration_ids = serializers.ListField(
        child=serializers.IntegerField(), allow_empty=False, max_length=1000
    )
    status = serializers.ChoiceField(
        choices=[
            Registration.Status.ATTENDED, Registration.Status.MISSED, Registration.Status.GOING
        ]
    )
