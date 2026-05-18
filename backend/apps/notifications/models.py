from django.conf import settings
from django.db import models

from apps.common.models import BaseModel


class Notification(BaseModel):
    class Type(models.TextChoices):
        NEW_CHAPTER = "new_chapter", "New Chapter"
        COMMENT_REPLY = "comment_reply", "Comment Reply"
        REVIEW_LIKE = "review_like", "Review Liked"
        COMMENT_LIKE = "comment_like", "Comment Liked"
        FOLLOW = "follow", "New Follower"
        SYSTEM = "system", "System"

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications"
    )
    type = models.CharField(max_length=50, choices=Type.choices)
    title = models.CharField(max_length=200)
    body = models.TextField(blank=True)
    is_read = models.BooleanField(default=False)
    # Polymorphic reference
    entity_type = models.CharField(max_length=50, blank=True)
    entity_id = models.UUIDField(null=True, blank=True)
    # Optional URL the client navigates to
    url = models.CharField(max_length=500, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["recipient", "is_read"]),
            models.Index(fields=["recipient", "-created_at"]),
        ]

    def __str__(self):
        return f"[{self.type}] → {self.recipient.username}: {self.title}"
