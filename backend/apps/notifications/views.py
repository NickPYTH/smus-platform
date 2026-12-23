from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "kind", "title", "text", "link", "is_read", "created_at"]


class NotificationListView(APIView):
    def get(self, request):
        queryset = Notification.objects.filter(user=request.user)
        return Response({
            "unread": queryset.filter(is_read=False).count(),
            "items": NotificationSerializer(queryset[:30], many=True).data,
        })


class ReadAllView(APIView):
    def post(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({"unread": 0})
