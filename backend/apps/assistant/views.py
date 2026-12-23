import logging

import requests
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.events.selectors import events_for
from apps.events.serializers import EventSerializer
from apps.gamification.tasks import check_achievements

from . import builtin, llm
from .models import ChatMessage

logger = logging.getLogger(__name__)

HISTORY_FOR_MODEL = 10


class QuestionSerializer(serializers.Serializer):
    text = serializers.CharField(max_length=500)


def serialize_messages(user, messages) -> list[dict]:
    ids = {event_id for message in messages for event_id in message.event_ids}
    events = {
        event.id: EventSerializer(event).data for event in events_for(user).filter(id__in=ids)
    }
    return [
        {
            "id": message.id,
            "role": message.role,
            "content": message.content,
            "created_at": message.created_at,
            "events": [events[i] for i in message.event_ids if i in events],
        }
        for message in messages
    ]


def generate_reply(user, text: str, previous: list[ChatMessage]) -> tuple[str, list[int]]:
    if llm.is_configured():
        history = [{"role": m.role, "content": m.content} for m in previous[-HISTORY_FOR_MODEL:]]
        try:
            return llm.reply(user, [*history, {"role": "user", "content": text}])
        except (requests.RequestException, ValueError, KeyError, IndexError):
            logger.exception("Языковая модель недоступна, отвечает встроенный консультант")
    last_ids = next((m.event_ids for m in reversed(previous) if m.event_ids), [])
    return builtin.reply(user, text, last_ids)


class ChatView(APIView):
    def get(self, request):
        recent = list(request.user.chat_messages.order_by("-id")[:40])[::-1]
        return Response({
            "mode": "llm" if llm.is_configured() else "builtin",
            "messages": serialize_messages(request.user, recent),
        })

    def post(self, request):
        serializer = QuestionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        text = serializer.validated_data["text"]
        user = request.user

        previous = list(user.chat_messages.order_by("-id")[:HISTORY_FOR_MODEL])[::-1]
        question = ChatMessage.objects.create(user=user, role=ChatMessage.Role.USER, content=text)
        content, event_ids = generate_reply(user, text, previous)
        answer = ChatMessage.objects.create(
            user=user, role=ChatMessage.Role.ASSISTANT, content=content, event_ids=event_ids
        )
        check_achievements.delay(user.id)
        return Response(
            serialize_messages(user, [question, answer]), status=status.HTTP_201_CREATED
        )

    def delete(self, request):
        request.user.chat_messages.all().delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
