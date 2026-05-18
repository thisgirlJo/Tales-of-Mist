import uuid

from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.db import models
from django.utils import timezone

from apps.common.models import BaseModel
from .managers import UserManager


class User(AbstractBaseUser, PermissionsMixin):
    """
    Custom user model using email as the primary identifier.
    Extends Django's auth framework so admin and permissions work out of the box.
    """

    class Role(models.TextChoices):
        READER = "reader", "Reader"
        AUTHOR = "author", "Author"
        TRANSLATOR = "translator", "Translator"
        MODERATOR = "moderator", "Moderator"
        ADMIN = "admin", "Admin"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, db_index=True)
    username = models.CharField(max_length=50, unique=True, db_index=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.READER, db_index=True)

    is_active = models.BooleanField(default=True)
    is_verified = models.BooleanField(default=False)
    is_staff = models.BooleanField(default=False)

    coins = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    objects = UserManager()

    class Meta:
        db_table = "users_user"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.username} <{self.email}>"

    @property
    def is_author_or_above(self) -> bool:
        return self.role in (self.Role.AUTHOR, self.Role.TRANSLATOR, self.Role.MODERATOR, self.Role.ADMIN)

    @property
    def is_moderator_or_above(self) -> bool:
        return self.role in (self.Role.MODERATOR, self.Role.ADMIN)


class Profile(BaseModel):
    """Extended public-facing profile data for a user."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    display_name = models.CharField(max_length=100, blank=True)
    bio = models.TextField(blank=True)
    avatar_url = models.URLField(max_length=500, blank=True)
    website = models.URLField(max_length=255, blank=True)
    social_links = models.JSONField(default=dict, blank=True)
    reading_stats = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = "users_profile"

    def __str__(self):
        return f"Profile({self.user.username})"


class EmailVerificationToken(models.Model):
    """Single-use token for email address confirmation."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="email_tokens")
    token = models.CharField(max_length=128, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)

    class Meta:
        db_table = "users_email_verification_token"

    def is_valid(self) -> bool:
        return not self.is_used and timezone.now() < self.expires_at


class PasswordResetToken(models.Model):
    """Single-use token for password reset flow."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="password_reset_tokens")
    token = models.CharField(max_length=128, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)

    class Meta:
        db_table = "users_password_reset_token"

    def is_valid(self) -> bool:
        return not self.is_used and timezone.now() < self.expires_at
