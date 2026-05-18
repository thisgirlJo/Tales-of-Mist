from django.conf import settings
from django.db import models

from apps.common.models import BaseModel


class Comment(BaseModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="comments"
    )
    chapter = models.ForeignKey(
        "chapters.Chapter", on_delete=models.CASCADE, related_name="comments"
    )
    parent = models.ForeignKey(
        "self", on_delete=models.CASCADE, null=True, blank=True, related_name="replies"
    )
    content = models.TextField()
    like_count = models.IntegerField(default=0)
    is_pinned = models.BooleanField(default=False)
    edited = models.BooleanField(default=False)

    class Meta:
        ordering = ["-is_pinned", "-created_at"]
        indexes = [
            models.Index(fields=["chapter", "-created_at"]),
            models.Index(fields=["parent"]),
        ]

    def __str__(self):
        return f"{self.user.username}: {self.content[:50]}"


class CommentLike(BaseModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    comment = models.ForeignKey(Comment, on_delete=models.CASCADE, related_name="likes")

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "comment"], name="unique_comment_like"),
        ]
