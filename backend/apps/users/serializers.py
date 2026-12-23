import re

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.core.fields import RelativeImageField
from apps.core.models import Branch, Category
from apps.core.serializers import BranchSerializer, CategorySerializer
from apps.gamification.services import level_for, total_points

from .models import User

NICKNAME_RE = re.compile(r"^[A-Za-zА-Яа-яЁё0-9_.]{3,32}$")


def clean_nickname(value: str, exclude_id: int | None = None) -> str:
    value = value.strip().lstrip("@")
    if not NICKNAME_RE.match(value):
        raise serializers.ValidationError(
            "От 3 до 32 символов: буквы, цифры, точка или подчёркивание."
        )
    if User.objects.filter(nickname__iexact=value).exclude(id=exclude_id).exists():
        raise serializers.ValidationError("Этот никнейм уже занят.")
    return value


def clean_phone(value: str) -> str:
    digits = re.sub(r"\D", "", value)
    if len(digits) == 11 and digits[0] in "78":
        digits = digits[1:]
    if len(digits) != 10:
        raise serializers.ValidationError("Введите номер полностью: +7 и 10 цифр.")
    return f"+7{digits}"


class UserBriefSerializer(serializers.ModelSerializer):
    """То, что видят другие участники. Без почты и телефона."""

    avatar = RelativeImageField(read_only=True)
    branch_name = serializers.CharField(source="branch.name", default=None, read_only=True)

    class Meta:
        model = User
        fields = ["id", "name", "nickname", "avatar", "branch_name", "position"]


class MeSerializer(serializers.ModelSerializer):
    avatar = RelativeImageField(required=False, allow_null=True)
    branch = BranchSerializer(read_only=True)
    interests = CategorySerializer(many=True, read_only=True)
    branch_id = serializers.PrimaryKeyRelatedField(
        source="branch", queryset=Branch.objects.all(), write_only=True, required=False
    )
    interest_ids = serializers.PrimaryKeyRelatedField(
        source="interests", queryset=Category.objects.all(), many=True,
        write_only=True, required=False,
    )
    points = serializers.SerializerMethodField()
    level = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "email", "name", "nickname", "phone", "role", "position", "about",
            "avatar", "onboarded", "branch", "interests", "branch_id", "interest_ids",
            "points", "level", "date_joined",
        ]
        read_only_fields = ["id", "email", "role", "date_joined"]

    def get_points(self, user):
        return total_points(user)

    def get_level(self, user):
        return level_for(total_points(user))

    def validate_nickname(self, value):
        return clean_nickname(value, self.instance.id if self.instance else None)

    def validate_phone(self, value):
        return clean_phone(value)


class RegisterSerializer(serializers.ModelSerializer):
    # Поле объявлено явно, чтобы вместо стандартной ошибки показать понятную.
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["email", "name", "nickname", "phone", "password"]

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Эта почта уже зарегистрирована. Попробуйте войти.")
        return value

    def validate_name(self, value):
        value = " ".join(value.split())
        if len(value) < 2:
            raise serializers.ValidationError("Напишите, как вас зовут.")
        return value

    def validate_nickname(self, value):
        return clean_nickname(value)

    def validate_phone(self, value):
        return clean_phone(value)

    def validate_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as error:
            raise serializers.ValidationError(error.messages) from error
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class LoginSerializer(TokenObtainPairSerializer):
    default_error_messages = {"no_active_account": "Неверная почта или пароль."}

    def validate(self, attrs):
        attrs[self.username_field] = attrs[self.username_field].strip().lower()
        return super().validate(attrs)
