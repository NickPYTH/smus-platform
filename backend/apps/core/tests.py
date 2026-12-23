from datetime import timedelta
from unittest.mock import patch

from django.core.management import call_command
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.assistant import builtin, llm
from apps.core.models import Branch, Category
from apps.events.models import Event, Registration
from apps.gamification.models import Achievement, PointTransaction, UserAchievement
from apps.gamification.services import level_for, total_points
from apps.notifications.models import Notification
from apps.users.models import User

Status = Registration.Status


# Задачи Celery выполняются сразу, без RabbitMQ.
@override_settings(CELERY_TASK_ALWAYS_EAGER=True, DEMO_MODE=True)
class BaseCase(APITestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        from config.celery import app
        app.conf.task_always_eager = True

    def setUp(self):
        self.branch = Branch.objects.create(name="Северный", city="Серов")
        self.sport = Category.objects.create(slug="sport", name="Спорт", color="#000000")
        self.science = Category.objects.create(slug="science", name="Наука", color="#111111")
        self.organizer = self.make_user("org", role=User.Role.ORGANIZER)
        self.anna = self.make_user("anna")
        self.boris = self.make_user("boris")

    def make_user(self, nickname, **extra):
        return User.objects.create_user(
            f"{nickname}@test.ru", "password1", name=nickname.title(), nickname=nickname,
            phone="+79000000000", **extra,
        )

    def make_event(self, days=3, **extra):
        start = timezone.now() + timedelta(days=days)
        defaults = {
            "title": "Волейбольный турнир", "summary": "Игры", "description": "Игры",
            "category": self.sport, "location": "Зал", "starts_at": start,
            "ends_at": start + timedelta(hours=2), "points": 50,
        }
        return Event.objects.create(**{**defaults, **extra})

    def act(self, user, method, url, data=None):
        self.client.force_authenticate(user)
        with self.captureOnCommitCallbacks(execute=True):
            return getattr(self.client, method)(url, data)


class AuthTests(BaseCase):
    payload = {
        "email": "New@Test.ru", "name": "Новый Человек", "nickname": "newbie",
        "phone": "8 (912) 345-67-89", "password": "password1",
    }

    def test_register_then_login(self):
        response = self.act(None, "post", "/api/auth/register/", self.payload)
        self.assertEqual(response.status_code, 201, response.data)
        user = User.objects.get(email="new@test.ru")
        self.assertEqual(user.phone, "+79123456789")
        self.assertEqual(user.role, User.Role.MEMBER)
        self.assertTrue(Notification.objects.filter(user=user).exists())

        login = self.act(None, "post", "/api/auth/login/",
                         {"email": "NEW@test.ru", "password": "password1"})
        self.assertEqual(login.status_code, 200)
        self.client.force_authenticate(None)
        me = self.client.get("/api/me/", HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        self.assertEqual(me.data["nickname"], "newbie")

    def test_register_rejects_duplicates_and_role(self):
        response = self.act(None, "post", "/api/auth/register/",
                            {**self.payload, "nickname": "ANNA", "email": "anna@test.ru"})
        self.assertEqual(response.status_code, 400)
        self.assertEqual({"nickname", "email"}, set(response.data))
        self.act(None, "post", "/api/auth/register/", {**self.payload, "role": "organizer"})
        self.assertEqual(User.objects.get(nickname="newbie").role, User.Role.MEMBER)

    def test_refresh_for_deleted_user_is_401(self):
        tokens = self.act(None, "post", "/api/auth/register/", self.payload).data
        User.objects.get(nickname="newbie").delete()
        response = self.act(None, "post", "/api/auth/refresh/", {"refresh": tokens["refresh"]})
        self.assertEqual(response.status_code, 401)

    @override_settings(DEMO_MODE=False)
    def test_demo_login_is_closed_outside_demo(self):
        response = self.act(None, "post", "/api/auth/demo/", {"role": "organizer"})
        self.assertEqual(response.status_code, 404)

    def test_profile_hides_contacts(self):
        response = self.act(self.boris, "get", f"/api/users/{self.anna.id}/")
        self.assertEqual(response.status_code, 200)
        self.assertNotIn("email", response.data)
        self.assertNotIn("phone", response.data)


class EventTests(BaseCase):
    def test_waitlist_and_promotion(self):
        event = self.make_event(capacity=1)
        url = f"/api/events/{event.id}"
        self.assertEqual(self.act(self.anna, "post", f"{url}/register/").data["my_status"], "going")
        second = self.act(self.boris, "post", f"{url}/register/")
        self.assertEqual(second.data["my_status"], "waitlist")
        self.assertIsNone(self.act(self.anna, "post", f"{url}/cancel/").data["my_status"])
        self.assertEqual(event.registrations.get(user=self.boris).status, Status.GOING)
        self.assertTrue(
            Notification.objects.filter(user=self.boris, title="Место освободилось").exists()
        )

    def test_past_event_is_closed(self):
        event = self.make_event(days=-1)
        response = self.act(self.anna, "post", f"/api/events/{event.id}/register/")
        self.assertEqual(response.status_code, 400)

    def test_attendance_awards_points_once_and_can_be_undone(self):
        event = self.make_event()
        registration = Registration.objects.create(event=event, user=self.anna, status=Status.GOING)
        url = f"/api/events/{event.id}/attendance/"
        body = {"registration_ids": [registration.id], "status": "attended"}
        for _ in range(2):
            self.assertEqual(self.act(self.organizer, "post", url, body).status_code, 200)
        self.assertEqual(total_points(self.anna), 50)
        self.act(self.organizer, "post", url, {**body, "status": "missed"})
        self.assertEqual(total_points(self.anna), 0)

    def test_member_cannot_manage(self):
        event = self.make_event()
        for method, url in [
            ("post", "/api/events/"), ("patch", f"/api/events/{event.id}/"),
            ("delete", f"/api/events/{event.id}/"),
            ("get", f"/api/events/{event.id}/participants/"),
            ("post", f"/api/events/{event.id}/attendance/"),
            ("get", "/api/stats/"), ("post", "/api/demo/reset/"),
        ]:
            self.assertEqual(self.act(self.anna, method, url, {}).status_code, 403, url)

    def test_review_only_after_visit(self):
        event = self.make_event(days=-1)
        url = f"/api/events/{event.id}/reviews/"
        self.assertEqual(self.act(self.anna, "post", url, {"rating": 5}).status_code, 400)
        Registration.objects.create(event=event, user=self.anna, status=Status.ATTENDED)
        for _ in range(2):
            self.assertEqual(self.act(self.anna, "post", url, {"rating": 5}).status_code, 201)
        self.assertEqual(PointTransaction.objects.filter(user=self.anna, kind="review").count(), 1)

    def test_organizer_creates_event(self):
        start = timezone.now() + timedelta(days=5)
        body = {
            "title": "Лекция", "summary": "Кратко", "description": "Полно", "location": "Зал",
            "category_id": self.science.id, "starts_at": start.isoformat(),
            "ends_at": (start - timedelta(hours=1)).isoformat(), "points": 40,
            "program": [{"time": "10:00", "title": "Начало"}],
        }
        self.assertEqual(self.act(self.organizer, "post", "/api/events/", body).status_code, 400)
        body["ends_at"] = (start + timedelta(hours=1)).isoformat()
        response = self.act(self.organizer, "post", "/api/events/", body)
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["category"]["slug"], "science")
        self.assertEqual(response.data["seats_taken"], 0)


class GamificationTests(BaseCase):
    def test_achievement_is_awarded_with_bonus(self):
        Achievement.objects.create(
            code="debut", title="Дебют", description="Посетить событие", icon="star",
            tier="bronze", metric="attended", threshold=1, bonus=20,
        )
        event = self.make_event()
        registration = Registration.objects.create(event=event, user=self.anna, status=Status.GOING)
        self.act(self.organizer, "post", f"/api/events/{event.id}/attendance/",
                 {"registration_ids": [registration.id], "status": "attended"})
        self.assertTrue(UserAchievement.objects.filter(user=self.anna).exists())
        self.assertEqual(total_points(self.anna), 70)

    def test_levels(self):
        self.assertEqual(level_for(0)["number"], 1)
        self.assertEqual(level_for(100)["title"], "Участник")
        self.assertEqual(level_for(9999)["progress"], 100)

    def test_rating_excludes_organizers(self):
        PointTransaction.objects.create(user=self.boris, amount=10, kind="x", title="x", key="x")
        response = self.act(self.anna, "get", "/api/rating/?period=month")
        self.assertEqual([r["user"]["nickname"] for r in response.data["rows"]], ["boris", "anna"])
        self.assertEqual(response.data["me"]["rank"], 2)


class AssistantTests(BaseCase):
    def setUp(self):
        super().setUp()
        self.anna.interests.add(self.science)
        self.game = self.make_event()
        self.talk = self.make_event(
            days=20, title="Конференция молодых учёных", category=self.science, capacity=1,
            program=[{"time": "10:00", "title": "Открытие"}],
        )

    def ask(self, text, previous=()):
        return builtin.reply(self.anna, text, list(previous))

    def test_recommends_by_interest(self):
        _, ids = self.ask("Что посоветуешь?")
        self.assertEqual(ids[0], self.talk.id)

    def test_filters_by_category_and_period(self):
        self.assertEqual(self.ask("Есть что-нибудь спортивное?")[1], [self.game.id])
        self.assertEqual(self.ask("Что будет на этой неделе?")[1], [self.game.id])

    def test_event_details_and_follow_up(self):
        answer, ids = self.ask("Расскажи про конференцию молодых ученых")
        self.assertEqual(ids, [self.talk.id])
        self.assertIn("Осталось 1 место", answer)
        self.assertIn("Открытие", self.ask("А какая там программа?", ids)[0])

    def test_my_registrations_and_progress(self):
        Registration.objects.create(event=self.game, user=self.anna, status=Status.GOING)
        self.assertEqual(self.ask("Куда я записан?")[1], [self.game.id])
        self.assertIn("0 баллов", self.ask("Сколько у меня баллов?")[0])

    @override_settings(LLM_BASE_URL="http://llm.test/v1", LLM_MODEL="test")
    def test_llm_uses_tools(self):
        def call(name, arguments):
            return {"content": None, "tool_calls": [
                {"id": name, "type": "function", "function": {"name": name, "arguments": arguments}}
            ]}
        replies = [
            call("search_events", '{"category": "sport"}'),
            call("show_events", f'{{"event_ids": [{self.game.id}, 99999]}}'),
            {"content": "Советую турнир."},
        ]
        with patch.object(llm, "_complete", side_effect=replies) as complete:
            response = self.act(self.anna, "post", "/api/assistant/", {"text": "Спорт?"})
        answer = response.data[1]
        self.assertEqual(answer["content"], "Советую турнир.")
        self.assertEqual([event["id"] for event in answer["events"]], [self.game.id])
        self.assertNotIn("anna@test.ru", str(complete.call_args_list))

    @override_settings(LLM_BASE_URL="http://llm.test/v1", LLM_MODEL="test")
    def test_falls_back_when_llm_fails(self):
        with patch.object(llm, "_complete", side_effect=ValueError("сбой")):
            response = self.act(self.anna, "post", "/api/assistant/", {"text": "Что посоветуешь?"})
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data[1]["events"])


@override_settings(DEMO_MODE=True)
class DemoTests(APITestCase):
    def test_seed_reset_and_every_screen(self):
        call_command("seed_demo", verbosity=0)
        call_command("seed_demo", reset=True, verbosity=0)
        self.assertEqual(User.objects.count(), 41)
        member = User.objects.get(email="member@demo.smus")
        organizer = User.objects.get(email="organizer@demo.smus")
        event = Event.objects.first()
        self.client.force_authenticate(member)
        for url in [
            "/api/me/", "/api/events/", "/api/events/?period=past", "/api/events/?mine=1&period=all",
            f"/api/events/{event.id}/", f"/api/events/{event.id}/reviews/", "/api/news/",
            "/api/rating/", "/api/rating/branches/", "/api/achievements/", "/api/points/",
            "/api/notifications/", "/api/assistant/", f"/api/users/{member.id}/",
        ]:
            self.assertEqual(self.client.get(url).status_code, 200, url)
        self.client.force_authenticate(organizer)
        stats = self.client.get("/api/stats/").data
        self.assertEqual(stats["members"], 40)
        self.assertEqual(stats["unmarked_events"], 1)
        for item in Event.objects.exclude(capacity=None):
            taken = item.registrations.filter(status__in=Registration.SEATED).count()
            self.assertLessEqual(taken, item.capacity, item.title)
