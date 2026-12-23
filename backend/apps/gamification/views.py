from collections import defaultdict

from django.db.models import Count
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.serializers import UserBriefSerializer

from .models import Achievement, PointTransaction, UserAchievement
from .serializers import AchievementSerializer, PointTransactionSerializer
from .services import PERIODS, leaderboard, level_for, metrics_for


class RatingView(APIView):
    def get(self, request):
        period = request.query_params.get("period", "all")
        if period not in PERIODS:
            raise ValidationError({"period": "Допустимо: month, half, all."})
        branch = request.query_params.get("branch")
        if branch and not branch.isdigit():
            raise ValidationError({"branch": "Укажите номер филиала."})

        users = list(leaderboard(period, int(branch) if branch else None))
        # Движение считается относительно общего рейтинга, поэтому только для него и показывается.
        show_change = period == "all" and not branch
        rows = [
            {
                "rank": position,
                "user": UserBriefSerializer(user).data,
                "points": user.score,
                "level": level_for(user.score)["title"] if period == "all" else None,
                "change": (
                    user.previous_rank - position if show_change and user.previous_rank else None
                ),
            }
            for position, user in enumerate(users, start=1)
        ]
        me = next((row for row in rows if row["user"]["id"] == request.user.id), None)
        return Response({"rows": rows[:50], "me": me, "total": len(rows)})


class BranchRatingView(APIView):
    """Филиалы сравниваются по среднему, чтобы большие не выигрывали числом людей."""

    def get(self, request):
        period = request.query_params.get("period", "all")
        if period not in PERIODS:
            raise ValidationError({"period": "Допустимо: month, half, all."})
        scores = defaultdict(list)
        for user in leaderboard(period):
            if user.branch:
                scores[user.branch].append(user.score)
        rows = [
            {
                "id": branch.id, "name": branch.name, "city": branch.city,
                "members": len(values), "average": round(sum(values) / len(values)),
            }
            for branch, values in scores.items()
        ]
        rows.sort(key=lambda row: (-row["average"], row["name"]))
        return Response(rows)


class AchievementListView(APIView):
    def get(self, request):
        metrics = metrics_for(request.user)
        earned = dict(
            UserAchievement.objects.filter(user=request.user)
            .values_list("achievement_id", "created_at")
        )
        items = Achievement.objects.annotate(owners_count=Count("owners"))
        return Response([
            {
                **AchievementSerializer(item).data,
                "owners": item.owners_count,
                "earned_at": earned.get(item.id),
                "progress": item.threshold if item.id in earned
                else min(metrics[item.metric], item.threshold),
            }
            for item in items
        ])


class PointHistoryView(ListAPIView):
    serializer_class = PointTransactionSerializer

    def get_queryset(self):
        return PointTransaction.objects.filter(user=self.request.user)[:50]
