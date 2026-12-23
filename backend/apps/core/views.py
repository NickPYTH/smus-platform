from django.conf import settings
from django.core.management import call_command
from django.db import connection
from rest_framework.exceptions import NotFound
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Branch, Category, News
from .permissions import IsOrganizer
from .serializers import BranchSerializer, CategorySerializer, NewsSerializer


class HealthView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        connection.ensure_connection()
        return Response({"status": "ok"})


class ConfigView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"demo_mode": settings.DEMO_MODE})


class BranchListView(ListAPIView):
    permission_classes = [AllowAny]
    queryset = Branch.objects.all()
    serializer_class = BranchSerializer


class CategoryListView(ListAPIView):
    permission_classes = [AllowAny]
    queryset = Category.objects.all()
    serializer_class = CategorySerializer


class NewsListView(ListAPIView):
    serializer_class = NewsSerializer

    def get_queryset(self):
        return News.objects.all()[:6]


class DemoResetView(APIView):
    """Возвращает демо к исходному виду. Удаляет всех, кто зарегистрировался за показ."""

    permission_classes = [IsOrganizer]

    def post(self, request):
        if not settings.DEMO_MODE:
            raise NotFound()
        call_command("seed_demo", reset=True)
        return Response({"status": "ok"})
