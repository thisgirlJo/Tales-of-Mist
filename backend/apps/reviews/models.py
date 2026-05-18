from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from apps.common.models import BaseModel


class Review(BaseModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews"
    )
    novel = models.ForeignKey(
        "novels.Novel", on_delete=models.CASCADE, related_name="reviews"
    )
    content = models.TextField()
    rating = models.SmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    like_count = models.IntegerField(default=0)
    edited = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "novel"], name="unique_review_per_user_novel"),
        ]
        indexes = [
            models.Index(fields=["novel", "-created_at"]),
        ]

    def __str__(self):
        return f"{self.user.username} ★{self.rating} on {self.novel.title}"


class ReviewLike(BaseModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    review = models.ForeignKey(Review, on_delete=models.CASCADE, related_name="likes")

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "review"], name="unique_review_like"),
        ]
