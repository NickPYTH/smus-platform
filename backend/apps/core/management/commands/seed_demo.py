import random
from datetime import datetime, time, timedelta

from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.assistant.models import ChatMessage
from apps.core import demo_data as data
from apps.core.models import Branch, Category, News
from apps.events.models import Event, Registration, Review
from apps.gamification.models import Achievement, PointTransaction, UserAchievement
from apps.gamification.services import award, leaderboard, metrics_for
from apps.notifications.models import Notification
from apps.users.models import User

Status = Registration.Status

TRANSLIT = dict(zip(
    "абвгдеёжзийклмнопрстуфхцчшщъыьэюя",
    ["a", "b", "v", "g", "d", "e", "e", "zh", "z", "i", "y", "k", "l", "m", "n", "o", "p", "r",
     "s", "t", "u", "f", "h", "c", "ch", "sh", "sch", "", "y", "", "e", "yu", "ya"],
    strict=True,
))


def translit(text: str) -> str:
    return "".join(TRANSLIT.get(char, char) for char in text.lower())


def at(days: int, hour: int) -> datetime:
    """Момент относительно сегодняшнего дня в часовом поясе площадки."""
    day = timezone.localdate() + timedelta(days=days)
    return datetime.combine(day, time(hour), tzinfo=timezone.get_current_timezone())


class Command(BaseCommand):
    help = "Загружает демо-данные. Без --reset ничего не делает, если данные уже есть."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Удалить всё и создать заново")

    @transaction.atomic
    def handle(self, *args, reset=False, **options):
        if not settings.DEMO_MODE:
            self.stdout.write("DEMO_MODE выключен, демо-данные не загружены.")
            return
        if User.objects.filter(email="member@demo.smus").exists():
            if not reset:
                self.stdout.write("Демо-данные уже загружены.")
                return
        if reset:
            self.clear()

        self.random = random.Random(2026)
        self.create_dictionaries()
        self.create_people()
        self.create_past_events()
        self.create_upcoming_events()
        self.finish_gamification()
        self.create_member_story()
        self.stdout.write(self.style.SUCCESS("Демо-данные загружены."))

    def clear(self):
        # Администраторы Django остаются, чтобы не потерять доступ в /admin/.
        for model in (ChatMessage, Notification, UserAchievement, PointTransaction, Review,
                      Registration, Event, Achievement, News):
            model.objects.all().delete()
        User.objects.filter(is_superuser=False).delete()
        Category.objects.all().delete()
        Branch.objects.all().delete()

    def create_dictionaries(self):
        self.branches = [Branch.objects.create(name=n, city=c) for n, c in data.BRANCHES]
        self.categories = {
            slug: Category.objects.create(slug=slug, name=name, color=color, order=i)
            for i, (slug, name, color) in enumerate(data.CATEGORIES)
        }
        for days, title, text in data.NEWS:
            News.objects.create(title=title, text=text, published_at=at(-days, 10))
        for i, (code, title, description, icon, tier, metric, threshold, bonus) in enumerate(
            data.ACHIEVEMENTS
        ):
            Achievement.objects.create(
                code=code, title=title, description=description, icon=icon, tier=tier,
                metric=metric, threshold=threshold, bonus=bonus, order=i,
            )

    def create_people(self):
        password = make_password(settings.DEMO_PASSWORD)
        self.organizer = User.objects.create(
            email="organizer@demo.smus", password=password, name="Марат Ибрагимов",
            nickname="marat", phone="+79000000000", role=User.Role.ORGANIZER,
            branch=self.branches[0], position="Председатель СМУС", onboarded=True,
        )
        names = [name for pair in zip(data.FEMALE, data.MALE, strict=True) for name in pair]
        slugs = list(self.categories)
        self.members, self.activity = [], {}
        for i, name in enumerate(names):
            first, last = name.split(" ")
            is_demo = i == 0
            nickname = translit(first) if is_demo else f"{translit(first)}.{translit(last)}"
            user = User.objects.create(
                email="member@demo.smus" if is_demo else f"{nickname}@demo.smus",
                password=password, name=name, nickname=nickname, phone=f"+7900000{i + 1:04d}",
                branch=self.branches[0 if is_demo else i % len(self.branches)],
                position="Инженер-проектировщик" if is_demo else self.random.choice(data.POSITIONS),
                about="Проектирую, бегаю по утрам и собираю команду на квизы." if is_demo else "",
                onboarded=True,
                date_joined=at(-self.random.randint(8, 185), 9),
            )
            chosen = ["science", "sport", "culture"] if is_demo else self.random.sample(slugs, 2)
            user.interests.set([self.categories[slug] for slug in chosen])
            self.members.append(user)
            self.activity[user.id] = 0.55 if is_demo else self.random.choice(
                [0.12, 0.2, 0.3, 0.4, 0.5, 0.7]
            )
            award(user, 20, "profile", "Заполнен профиль", key="profile", created_at=user.date_joined)
        self.demo = self.members[0]

    def make_event(self, days, hour, hours, slug, branch, fmt, place, capacity, points,
                   title, summary, description="", program=()):
        start = at(days, hour)
        return Event.objects.create(
            title=title, summary=summary, description=description or f"{summary}.",
            program=[{"time": t, "title": text} for t, text in program],
            category=self.categories[slug],
            branch=None if branch is None else self.branches[branch],
            format=fmt, location=place, starts_at=start, ends_at=start + timedelta(hours=hours),
            capacity=capacity, points=points, created_by=self.organizer,
        )

    def pick_people(self, event, limit):
        """Активные и те, кому интересна тема, попадают в список чаще."""
        def weight(user):
            interested = event.category in self.interests[user.id]
            return self.random.random() * (self.activity[user.id] + (0.35 if interested else 0))
        people = [u for u in self.members if u != self.demo]
        return sorted(people, key=weight, reverse=True)[:limit]

    def create_past_events(self):
        self.interests = {user.id: set(user.interests.all()) for user in self.members}
        demo_visits = {4, 6, 9, 10, 13}  # номера событий, на которых была Алина
        for index, row in enumerate(data.PAST):
            event = self.make_event(*[-row[0], *row[1:]])
            unmarked = index == len(data.PAST) - 1
            size = min(event.capacity, self.random.randint(12, 17) + index)
            people = self.pick_people(event, size)
            if index in demo_visits:
                people.append(self.demo)
            for user in people:
                came = user == self.demo or self.random.random() < 0.74 + index * 0.01
                status = Status.GOING if unmarked else Status.ATTENDED if came else Status.MISSED
                Registration.objects.create(
                    event=event, user=user, status=status,
                    created_at=event.starts_at - timedelta(days=self.random.randint(1, 9)),
                )
                if status != Status.ATTENDED:
                    continue
                award(user, event.points, "attendance", event.title,
                      key=f"attendance:{event.id}", created_at=event.ends_at)
                # Последнее посещённое событие Алины остаётся без отзыва — для показа.
                skip = user == self.demo and index == max(demo_visits)
                if not skip and self.random.random() < 0.4:
                    rating, text = self.random.choice(data.REVIEWS)
                    when = event.ends_at + timedelta(hours=self.random.randint(1, 20))
                    Review.objects.create(
                        event=event, user=user, rating=rating, text=text, created_at=when
                    )
                    award(user, 10, "review", f"Отзыв: {event.title}",
                          key=f"review:{event.id}", created_at=when)

    def create_upcoming_events(self):
        self.upcoming = []
        for index, row in enumerate(data.UPCOMING):
            event = self.make_event(*row)
            self.upcoming.append(event)
            is_full = index == 3  # событие без мест показывает лист ожидания
            size = event.capacity + 2 if is_full else self.random.randint(5, 26 - index)
            size = min(size, len(self.members) - 1, event.capacity + 2)
            for order, user in enumerate(self.pick_people(event, size)):
                Registration.objects.create(
                    event=event, user=user,
                    status=Status.GOING if order < event.capacity else Status.WAITLIST,
                    created_at=timezone.now() - timedelta(hours=60 - order),
                )

    def finish_gamification(self):
        achievements = list(Achievement.objects.all())
        for user in self.members:
            metrics = metrics_for(user)
            last = (
                PointTransaction.objects.filter(user=user, kind="attendance").first()
            )
            moment = last.created_at if last else user.date_joined
            for item in achievements:
                if metrics[item.metric] < item.threshold:
                    continue
                UserAchievement.objects.create(user=user, achievement=item, created_at=moment)
                award(user, item.bonus, "achievement", f"Достижение «{item.title}»",
                      key=f"achievement:{item.code}", created_at=moment)
        ranked = list(leaderboard("all"))
        for position, user in enumerate(ranked, start=1):
            shift = 3 if user == self.demo else self.random.choice([-2, -1, 0, 0, 1, 2])
            user.previous_rank = max(1, position + shift)
        User.objects.bulk_update(ranked, ["previous_rank"])

    def create_member_story(self):
        """Запись Алины на ближайшее событие и её уведомления."""
        quiz = self.upcoming[0]
        Registration.objects.create(event=quiz, user=self.demo, status=Status.GOING)
        now = timezone.now()
        for hours, kind, title, text, link, read in [
            (2, "event", "Вы записаны", f"«{quiz.title}». Ждём вас завтра в 18:00.",
             f"/events/{quiz.id}", False),
            (26, "achievement", "Вы поднялись в рейтинге", "Плюс 3 места за неделю.", "/rating", False),
            (140, "event", "Как прошёл квиз?", "Оставьте отзыв и получите 10 баллов.",
             "/events?tab=mine", True),
        ]:
            Notification.objects.create(
                user=self.demo, kind=kind, title=title, text=text, link=link, is_read=read,
                created_at=now - timedelta(hours=hours),
            )
