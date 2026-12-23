from django.conf import settings
from django.db import transaction
from rest_framework import status
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.generics import RetrieveAPIView, RetrieveUpdateAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.core.serializers import CategorySerializer
from apps.events.models import Registration
from apps.gamification.models import UserAchievement
from apps.gamification.serializers import EarnedAchievementSerializer
from apps.gamification.services import award, level_for, rank_of, total_points
from apps.gamification.tasks import check_achievements

from .models import User
from .serializers import LoginSerializer, MeSerializer, RegisterSerializer, UserBriefSerializer
from .tasks import send_welcome

DEMO_EMAILS = {
    "member": "member@demo.smus",
    "organizer": "organizer@demo.smus",
}


def tokens_for(user) -> dict:
    refresh = RefreshToken.for_user(user)
    return {"access": str(refresh.access_token), "refresh": str(refresh)}


class RegisterView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        transaction.on_commit(lambda: send_welcome.delay(user.id))
        return Response(tokens_for(user), status=status.HTTP_201_CREATED)


class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer


class RefreshView(TokenRefreshView):
    """Библиотека падает с 500, если пользователь удалён (например, после сброса демо)."""

    def post(self, request, *args, **kwargs):
        try:
            return super().post(request, *args, **kwargs)
        except User.DoesNotExist as error:
            raise InvalidToken("Пользователь не найден.") from error


class DemoLoginView(APIView):
    """Вход одной кнопкой для показа. Работает только при DEMO_MODE=1."""

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        if not settings.DEMO_MODE:
            raise NotFound()
        email = DEMO_EMAILS.get(str(request.data.get("role")))
        if email is None:
            raise ValidationError({"role": "Укажите member или organizer."})
        user = User.objects.filter(email=email).first()
        if user is None:
            raise NotFound("Демо-данные не загружены.")
        return Response(tokens_for(user))


class MeView(RetrieveUpdateAPIView):
    serializer_class = MeSerializer
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        return self.request.user

    @transaction.atomic
    def perform_update(self, serializer):
        user = serializer.save()
        if user.onboarded and user.branch_id and user.interests.exists():
            award(user, 20, "profile", "Заполнен профиль", key="profile")
        transaction.on_commit(lambda: check_achievements.delay(user.id))


class UserProfileView(RetrieveAPIView):
    queryset = User.objects.filter(is_active=True).select_related("branch")
    serializer_class = UserBriefSerializer

    def retrieve(self, request, *args, **kwargs):
        user = self.get_object()
        points = total_points(user)
        earned = UserAchievement.objects.filter(user=user).select_related("achievement")
        return Response({
            **self.get_serializer(user).data,
            "about": user.about,
            "interests": CategorySerializer(user.interests.all(), many=True).data,
            "points": points,
            "level": level_for(points),
            "rank": rank_of(user),
            "attended": Registration.objects.filter(
                user=user, status=Registration.Status.ATTENDED
            ).count(),
            "achievements": EarnedAchievementSerializer(earned, many=True).data,
        })
