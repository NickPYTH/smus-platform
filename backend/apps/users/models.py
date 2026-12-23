from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.db.models.functions import Lower


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password=None, **extra):
        if not email:
            raise ValueError("Нужна почта")
        user = self.model(email=email.strip().lower(), **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra):
        extra.update(is_staff=True, is_superuser=True, role=User.Role.ORGANIZER)
        return self.create_user(email, password, **extra)


class User(AbstractUser):
    class Role(models.TextChoices):
        MEMBER = "member", "Участник"
        ORGANIZER = "organizer", "Организатор СМУС"

    username = None
    first_name = None
    last_name = None

    email = models.EmailField("Почта", unique=True)
    name = models.CharField("Имя", max_length=120)
    nickname = models.CharField("Никнейм", max_length=32)
    phone = models.CharField("Телефон", max_length=20)
    role = models.CharField("Роль", max_length=12, choices=Role.choices, default=Role.MEMBER)
    branch = models.ForeignKey(
        "core.Branch", verbose_name="Филиал", null=True, blank=True,
        on_delete=models.SET_NULL, related_name="users",
    )
    interests = models.ManyToManyField("core.Category", verbose_name="Интересы", blank=True)
    position = models.CharField("Должность", max_length=120, blank=True)
    about = models.CharField("О себе", max_length=300, blank=True)
    avatar = models.ImageField("Фото", upload_to="avatars/", blank=True)
    onboarded = models.BooleanField("Прошёл знакомство", default=False)
    previous_rank = models.PositiveIntegerField("Прошлое место", null=True, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["name", "nickname", "phone"]

    objects = UserManager()

    class Meta:
        verbose_name = "пользователь"
        verbose_name_plural = "пользователи"
        constraints = [
            models.UniqueConstraint(Lower("nickname"), name="unique_nickname_ci"),
        ]

    def __str__(self):
        return f"{self.name} (@{self.nickname})"

    def get_full_name(self):
        return self.name

    def get_short_name(self):
        return self.name.split(" ")[0]

    @property
    def is_organizer(self) -> bool:
        return self.role == self.Role.ORGANIZER
