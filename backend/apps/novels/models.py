from django.conf import settings
from django.contrib.postgres.indexes import GinIndex
from django.contrib.postgres.search import SearchVectorField
from django.db import models
from django.utils.text import slugify

from apps.common.models import BaseModel


class Genre(BaseModel):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, db_index=True)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)


class Tag(BaseModel):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, db_index=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)


class Novel(BaseModel):
    class Status(models.TextChoices):
        ONGOING = "ongoing", "Ongoing"
        COMPLETED = "completed", "Completed"
        HIATUS = "hiatus", "Hiatus"
        DROPPED = "dropped", "Dropped"

    title = models.CharField(max_length=300)
    slug = models.SlugField(max_length=320, unique=True, db_index=True)
    description = models.TextField(blank=True)
    cover_url = models.URLField(max_length=500, blank=True)

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="authored_novels",
    )
    translator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="translated_novels",
    )

    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.ONGOING, db_index=True
    )
    is_premium = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False, db_index=True)

    view_count = models.BigIntegerField(default=0)
    chapter_count = models.IntegerField(default=0)
    bookmark_count = models.IntegerField(default=0)
    avg_rating = models.DecimalField(max_digits=3, decimal_places=2, default=0.0)
    rating_count = models.IntegerField(default=0)

    genres = models.ManyToManyField(Genre, related_name="novels", blank=True)
    tags = models.ManyToManyField(Tag, related_name="novels", blank=True)

    search_vector = SearchVectorField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            GinIndex(fields=["search_vector"]),
            models.Index(fields=["author"]),
            models.Index(fields=["status", "-created_at"]),
            models.Index(fields=["-view_count"]),
            models.Index(fields=["-bookmark_count"]),
        ]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.title)[:300]
            self.slug = base_slug
            counter = 1
            while Novel.objects.filter(slug=self.slug).exclude(pk=self.pk).exists():
                self.slug = f"{base_slug}-{counter}"
                counter += 1
        super().save(*args, **kwargs)
