"""
Report model lives in common so all apps can reference it without circular imports.
"""
import uuid

from django.conf import settings
from django.db import models

from .models import BaseModel


class Report(BaseModel):
    class ContentType(models.TextChoices):
        NOVEL = "novel", "Novel"
        CHAPTER = "chapter", "Chapter"
        COMMENT = "comment", "Comment"
        REVIEW = "review", "Review"
        USER = "user", "User"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        RESOLVED = "resolved", "Resolved"
        DISMISSED = "dismissed", "Dismissed"

    class Reason(models.TextChoices):
        SPAM = "spam", "Spam"
        INAPPROPRIATE = "inappropriate", "Inappropriate Content"
        HATE_SPEECH = "hate_speech", "Hate Speech"
        COPYRIGHT = "copyright", "Copyright Violation"
        MISINFORMATION = "misinformation", "Misinformation"
        OTHER = "other", "Other"

    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="reports_submitted",
    )
    content_type = models.CharField(max_length=50, choices=ContentType.choices)
    content_id = models.UUIDField()
    reason = models.CharField(max_length=50, choices=Reason.choices)
    description = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    resolved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reports_resolved",
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status"]),
            models.Index(fields=["content_type", "content_id"]),
        ]

    def __str__(self):
        return f"Report({self.content_type}:{self.content_id}) — {self.reason}"
