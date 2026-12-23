from .models import Notification


def notify(user, kind: str, title: str, text: str = "", link: str = "") -> Notification:
    return Notification.objects.create(
        user=user, kind=kind, title=title[:160], text=text[:500], link=link
    )
