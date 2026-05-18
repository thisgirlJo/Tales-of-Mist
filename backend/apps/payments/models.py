from django.conf import settings
from django.db import models

from apps.common.models import BaseModel


class Plan(BaseModel):
    """Subscription plans (managed via admin or seed)."""

    class Interval(models.TextChoices):
        MONTH = "month", "Monthly"
        YEAR = "year", "Annual"

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, unique=True)
    description = models.TextField(blank=True)
    interval = models.CharField(max_length=20, choices=Interval.choices, default=Interval.MONTH)
    price_cents = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="USD")
    stripe_price_id = models.CharField(max_length=255, blank=True)
    coin_grant = models.PositiveIntegerField(default=0, help_text="Coins granted on each billing period")
    is_active = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "price_cents"]

    def __str__(self):
        return f"{self.name} ({self.interval})"

    @property
    def price_dollars(self) -> float:
        return self.price_cents / 100


class CoinBundle(BaseModel):
    """Buy-once coin packs (one-shot purchase, not a subscription)."""

    name = models.CharField(max_length=100)
    coins = models.PositiveIntegerField()
    price_cents = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="USD")
    stripe_price_id = models.CharField(max_length=255, blank=True)
    is_active = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "price_cents"]

    def __str__(self):
        return f"{self.name} — {self.coins} coins"


class Subscription(BaseModel):
    class Status(models.TextChoices):
        TRIALING = "trialing", "Trialing"
        ACTIVE = "active", "Active"
        PAST_DUE = "past_due", "Past Due"
        CANCELLED = "cancelled", "Cancelled"
        EXPIRED = "expired", "Expired"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="subscriptions"
    )
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT, related_name="subscriptions")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    stripe_customer_id = models.CharField(max_length=255, blank=True)
    stripe_subscription_id = models.CharField(max_length=255, blank=True, db_index=True)
    current_period_start = models.DateTimeField(null=True, blank=True)
    current_period_end = models.DateTimeField(null=True, blank=True)
    cancel_at_period_end = models.BooleanField(default=False)

    class Meta:
        indexes = [
            models.Index(fields=["user", "status"]),
        ]

    def __str__(self):
        return f"{self.user.username} → {self.plan.name} ({self.status})"


class Transaction(BaseModel):
    class Type(models.TextChoices):
        SUBSCRIPTION = "subscription", "Subscription"
        COIN_PURCHASE = "coin_purchase", "Coin Purchase"
        CHAPTER_UNLOCK = "chapter_unlock", "Chapter Unlock"
        REFUND = "refund", "Refund"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        COMPLETED = "completed", "Completed"
        FAILED = "failed", "Failed"
        REFUNDED = "refunded", "Refunded"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="transactions"
    )
    type = models.CharField(max_length=30, choices=Type.choices)
    amount_cents = models.IntegerField(default=0)
    currency = models.CharField(max_length=3, default="USD")
    coins_delta = models.IntegerField(default=0, help_text="Net change in user coins")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    stripe_payment_intent_id = models.CharField(max_length=255, blank=True, db_index=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["user", "-created_at"]),
        ]

    def __str__(self):
        return f"{self.type} {self.amount_cents}c → {self.user_id}"


class ChapterUnlock(BaseModel):
    """Records that a user has spent coins to unlock a premium chapter."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="chapter_unlocks"
    )
    chapter = models.ForeignKey("chapters.Chapter", on_delete=models.CASCADE)
    coins_spent = models.PositiveIntegerField(default=0)
    transaction = models.ForeignKey(
        Transaction, on_delete=models.SET_NULL, null=True, blank=True
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "chapter"], name="unique_unlock_per_user_chapter"),
        ]
        indexes = [
            models.Index(fields=["user"]),
        ]

    def __str__(self):
        return f"{self.user.username} unlocked {self.chapter_id}"
