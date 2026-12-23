from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from apps.assistant.views import ChatView
from apps.core import views as core
from apps.core.stats import DashboardView
from apps.events.views import EventViewSet
from apps.gamification import views as gamification
from apps.notifications.views import NotificationListView, ReadAllView
from apps.users import views as users

router = DefaultRouter()
router.register("events", EventViewSet, basename="event")

api = [
    path("health/", core.HealthView.as_view()),
    path("config/", core.ConfigView.as_view()),
    path("auth/register/", users.RegisterView.as_view()),
    path("auth/login/", users.LoginView.as_view()),
    path("auth/refresh/", users.RefreshView.as_view()),
    path("auth/demo/", users.DemoLoginView.as_view()),
    path("me/", users.MeView.as_view()),
    path("users/<int:pk>/", users.UserProfileView.as_view()),
    path("branches/", core.BranchListView.as_view()),
    path("categories/", core.CategoryListView.as_view()),
    path("news/", core.NewsListView.as_view()),
    path("rating/", gamification.RatingView.as_view()),
    path("rating/branches/", gamification.BranchRatingView.as_view()),
    path("achievements/", gamification.AchievementListView.as_view()),
    path("points/", gamification.PointHistoryView.as_view()),
    path("notifications/", NotificationListView.as_view()),
    path("notifications/read-all/", ReadAllView.as_view()),
    path("assistant/", ChatView.as_view()),
    path("stats/", DashboardView.as_view()),
    path("demo/reset/", core.DemoResetView.as_view()),
    path("", include(router.urls)),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include(api)),
]
