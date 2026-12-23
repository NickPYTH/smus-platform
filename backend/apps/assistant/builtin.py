"""Встроенный консультант: понимает типовые вопросы и отвечает по базе событий без интернета."""

import re
from datetime import datetime, time, timedelta

from django.utils import timezone

from apps.events.selectors import events_for

from .tools import (
    human_date,
    my_progress,
    my_registrations,
    recommend_events,
    search_events,
    seats_left,
)

CATEGORY_STEMS = {
    "science": ["науч", "наук", "конференц", "доклад", "исследов", "стать"],
    "sport": ["спорт", "бег", "пробеж", "футбол", "волейбол", "турнир", "йог", "лыж", "трениров"],
    "learning": ["обуч", "учеб", "курс", "лекци", "мастер", "воркшоп", "тренинг", "навык"],
    "volunteer": ["волонт", "доброволь", "эколог", "благотвор", "донор"],
    "culture": ["культур", "кино", "музе", "театр", "концерт", "квиз", "экскурс", "настольн"],
}
MONTH_STEMS = [
    "январ", "феврал", "март", "апрел", "мая", "июн", "июл", "август", "сентябр", "октябр",
    "ноябр", "декабр",
]
HELP = (
    "Я помогаю выбрать события СМУС. Спросите, например:\n"
    "- «Что посоветуешь?»\n"
    "- «Что будет на этой неделе?»\n"
    "- «Есть что-нибудь спортивное?»\n"
    "- «Куда я записан?»\n"
    "- «Сколько у меня баллов?»"
)


def normalize(text: str) -> str:
    return text.lower().replace("ё", "е")


def words_of(text: str) -> list[str]:
    return re.findall(r"[a-zа-я0-9]+", normalize(text))


def has(words: list[str], *stems: str) -> bool:
    return any(word.startswith(stem) for word in words for stem in stems)


def plural(number: int, one: str, few: str, many: str) -> str:
    if number % 10 == 1 and number % 100 != 11:
        return f"{number} {one}"
    if number % 10 in (2, 3, 4) and number % 100 not in (12, 13, 14):
        return f"{number} {few}"
    return f"{number} {many}"


def parse_period(words: list[str]) -> tuple[datetime, datetime, str] | None:
    now = timezone.localtime()
    today = now.date()

    def span(start_day, days, label):
        zone = timezone.get_current_timezone()
        start = datetime.combine(start_day, time.min, tzinfo=zone)
        return start, start + timedelta(days=days), label

    if "сегодня" in words:
        return span(today, 1, "сегодня")
    if "послезавтра" in words:
        return span(today + timedelta(days=2), 1, "послезавтра")
    if "завтра" in words:
        return span(today + timedelta(days=1), 1, "завтра")
    if has(words, "выходн"):
        if today.weekday() == 6:
            return span(today, 1, "в эти выходные")
        return span(today + timedelta(days=5 - today.weekday()), 2, "в выходные")
    if has(words, "недел"):
        if has(words, "следующ"):
            return span(today + timedelta(days=7 - today.weekday()), 7, "на следующей неделе")
        return span(today, 7, "в ближайшие 7 дней")
    for number, stem in enumerate(MONTH_STEMS, start=1):
        if has(words, stem):
            year = today.year + (1 if number < today.month else 0)
            start = today.replace(year=year, month=number, day=1)
            days = ((start + timedelta(days=32)).replace(day=1) - start).days
            return span(start, days, f"за {start.strftime('%m.%Y')}")
    if has(words, "месяц"):
        return span(today, 30, "в ближайшие 30 дней")
    return None


def find_by_title(user, words: list[str]):
    """Ищет событие, название которого упомянуто в вопросе."""
    best, best_share = None, 0.0
    for event in search_events(user, limit=200):
        stems = {word[:5] for word in words_of(event.title) if len(word) >= 4}
        if not stems:
            continue
        hits = sum(1 for stem in stems if has(words, stem))
        share = hits / len(stems)
        if (hits >= 2 or share >= 0.5) and share > best_share:
            best, best_share = event, share
    return best


def event_line(event) -> str:
    return f"- **{event.title}** — {human_date(event.starts_at)}, {event.location}"


def event_details(event, words: list[str]) -> str:
    left = seats_left(event)
    if left is None:
        seats = "Количество мест не ограничено."
    elif left == 0:
        seats = "Свободных мест нет, но можно встать в лист ожидания."
    else:
        seats = f"Осталось {plural(left, 'место', 'места', 'мест')} из {event.capacity}."
    lines = [
        f"**{event.title}** — {human_date(event.starts_at)}, {event.location}.",
        event.summary,
        f"{seats} За участие — {plural(event.points, 'балл', 'балла', 'баллов')}.",
    ]
    if has(words, "программ", "распис", "план") and event.program:
        lines.append("Программа:")
        lines[-1] += "".join(f"\n- {item['time']} {item['title']}" for item in event.program)
    if event.my_status == "going":
        lines.append("Вы уже записаны.")
    elif event.my_status == "waitlist":
        lines.append("Вы в листе ожидания.")
    else:
        lines.append("Записаться можно кнопкой на карточке ниже.")
    return "\n\n".join(lines)


def recommendation(user, intro: str) -> tuple[str, list[int]]:
    picks = recommend_events(user)
    if not picks:
        return "Подходящих событий со свободными местами пока нет. Загляните в афишу позже.", []
    lines = [f"- **{event.title}** — {reason}" for event, reason in picks]
    return f"{intro}\n\n" + "\n".join(lines), [event.id for event, _ in picks]


def reply(user, text: str, previous_event_ids: list[int]) -> tuple[str, list[int]]:
    words = words_of(text)

    if len(words) <= 3 and has(words, "привет", "здравств", "добр", "хай"):
        return f"Привет, {user.get_short_name()}!\n\n{HELP}", []
    if len(words) <= 3 and has(words, "спасиб", "благодар"):
        return "Пожалуйста! Если захотите выбрать ещё что-нибудь, пишите.", []
    if has(words, "умеешь", "можешь", "помощь"):
        return HELP, []

    if has(words, "записан", "запис") and has(words, "я", "мои", "моя", "мне") and not has(
        words, "запиши", "записаться"
    ) or (has(words, "мои") and has(words, "событ", "мероприят")):
        events = my_registrations(user)
        if not events:
            return recommendation(user, "Вы пока никуда не записаны. Могу предложить:")
        return "Вы записаны:\n\n" + "\n".join(map(event_line, events)), [e.id for e in events[:4]]

    event = find_by_title(user, words)
    if event:
        return event_details(event, words), [event.id]

    category = next((s for s, stems in CATEGORY_STEMS.items() if has(words, *stems)), None)
    period = parse_period(words)

    if not category and not period:
        if has(words, "балл", "очк", "рейтинг", "мест") and has(
            words, "мой", "мое", "мои", "меня", "мне", "я"
        ) or has(words, "достижен", "уровен", "уровн", "ачив"):
            return progress_answer(user), []

        asks_details = has(
            words, "когда", "где", "сколько", "программ", "адрес", "мест", "подробн", "там", "нем"
        )
        if asks_details and previous_event_ids:
            previous = events_for(user).filter(id=previous_event_ids[0]).first()
            if previous:
                return event_details(previous, words), [previous.id]

        if has(words, "балл", "очк", "рейтинг"):
            return (
                "Баллы начисляются за посещение событий, отзывы, заполненный профиль и достижения. "
                "Сколько даёт событие, видно на его карточке. Из баллов складываются уровень "
                "и место в рейтинге."
            ), []
        if has(words, "отмен"):
            return (
                "Откройте событие и нажмите «Отменить запись». Место сразу перейдёт "
                "первому в листе ожидания."
            ), []
        if has(words, "запис", "зарегистр"):
            return recommendation(
                user,
                "Нажмите «Записаться» на карточке события. Если мест нет, "
                "попадёте в лист ожидания. Например, сейчас открыта запись:",
            )
        if has(words, "совет", "посовет", "порекоменд", "рекоменд", "подбер", "подойд", "интересн",
               "куда", "сходить"):
            return recommendation(user, "Посмотрел ваши интересы и филиал. Советую:")

    online = "online" if has(words, "онлайн", "удален", "дистанц") else None
    free = has(words, "свободн")
    if category or period or online or free or has(words, "событ", "мероприят", "афиш", "будет"):
        start, end, label = period or (None, None, "")
        events = search_events(
            user, category=category, start=start, end=end, format=online, only_available=free
        )
        if events:
            count = plural(len(events), "событие", "события", "событий")
            title = f"Нашёл {count}{' ' + label if label else ''}:"
            return title + "\n\n" + "\n".join(map(event_line, events)), [e.id for e in events[:4]]
        return recommendation(
            user, f"По этому запросу {label + ' ' if label else ''}ничего нет. Зато могу предложить:"
        )

    return recommendation(
        user, "Я отвечаю на вопросы о событиях СМУС, баллах и записях. Могу начать с подборки для вас:"
    )


def progress_answer(user) -> str:
    progress = my_progress(user)
    level = progress["level"]
    points = plural(progress["points"], "балл", "балла", "баллов")
    lines = [f"У вас {points}, уровень «{level['title']}»."]
    if progress["rank"]:
        lines[0] += f" Место в рейтинге: {progress['rank']}."
    if level["next_points"]:
        left = plural(level["next_points"] - progress["points"], "балл", "балла", "баллов")
        lines.append(f"До уровня «{level['next_title']}» осталось {left}.")
    nearest = progress["nearest_achievement"]
    if nearest:
        lines.append(
            f"Ближайшее достижение — «{nearest['title']}»: {nearest['condition'].lower()} "
            f"({nearest['progress']})."
        )
    return "\n\n".join(lines)
