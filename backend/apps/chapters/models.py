from django.conf import settings
from django.db import models

from apps.common.models import BaseModel
from apps.novels.models import Novel


class Chapter(BaseModel):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        SCHEDULED = "scheduled", "Scheduled"
        PUBLISHED = "published", "Published"

    novel = models.ForeignKey(Novel, on_delete=models.CASCADE, related_name="chapters")
    title = models.CharField(max_length=300)
    chapter_number = models.PositiveIntegerField()
    content = models.TextField()
    word_count = models.IntegerField(default=0)

    is_premium = models.BooleanField(default=False)
    coin_cost = models.PositiveIntegerField(default=0)

    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    published_at = models.DateTimeField(null=True, blank=True)
    scheduled_at = models.DateTimeField(null=True, blank=True)
    view_count = models.BigIntegerField(default=0)

    class Meta:
        ordering = ["novel", "chapter_number"]
        constraints = [
            models.UniqueConstraint(fields=["novel", "chapter_number"], name="unique_chapter_per_novel"),
        ]
        indexes = [
            models.Index(fields=["novel", "status"]),
            models.Index(fields=["novel", "chapter_number"]),
            models.Index(fields=["status", "scheduled_at"]),
        ]

    def __str__(self):
        return f"{self.novel.title} — Ch.{self.chapter_number}: {self.title}"

    def save(self, *args, **kwargs):
        # Auto-compute word count from content
        if self.content:
            self.word_count = len(self.content.split())
        super().save(*args, **kwargs)


class ReadingProgress(BaseModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reading_progress")
    novel = models.ForeignKey(Novel, on_delete=models.CASCADE)
    last_chapter = models.ForeignKey(Chapter, on_delete=models.SET_NULL, null=True, blank=True)
    progress_pct = models.DecimalField(max_digits=5, decimal_places=2, default=0.0)
    last_read_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "novel"], name="unique_progress_per_user_novel"),
        ]
        indexes = [
            models.Index(fields=["user", "-last_read_at"]),
        ]

    def __str__(self):
        return f"{self.user.username} → {self.novel.title} ({self.progress_pct}%)"


class Bookmark(BaseModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="bookmarks")
    novel = models.ForeignKey(Novel, on_delete=models.CASCADE, related_name="bookmarks")
    chapter = models.ForeignKey(Chapter, on_delete=models.SET_NULL, null=True, blank=True)
    note = models.TextField(blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "novel"], name="unique_bookmark_per_user_novel"),
        ]
        indexes = [
            models.Index(fields=["user"]),
        ]

    def __str__(self):
        return f"{self.user.username} ★ {self.novel.title}"


class ReadingHistory(models.Model):
    """Append-only log of every chapter read by every user."""

    id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reading_history")
    chapter = models.ForeignKey(Chapter, on_delete=models.CASCADE)
    read_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-read_at"]
        indexes = [
            models.Index(fields=["user", "-read_at"]),
        ]
