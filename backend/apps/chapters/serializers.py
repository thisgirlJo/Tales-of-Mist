from rest_framework import serializers

from .models import Bookmark, Chapter, ReadingHistory, ReadingProgress


class ChapterListSerializer(serializers.ModelSerializer):
    """Compact representation for chapter lists (no content body)."""

    class Meta:
        model = Chapter
        fields = [
            "id", "chapter_number", "title", "word_count",
            "is_premium", "coin_cost", "status",
            "published_at", "view_count", "created_at",
        ]


class ChapterDetailSerializer(serializers.ModelSerializer):
    """Full chapter including content body."""

    class Meta:
        model = Chapter
        fields = [
            "id", "novel", "chapter_number", "title", "content",
            "word_count", "is_premium", "coin_cost", "status",
            "published_at", "scheduled_at", "view_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "novel", "word_count", "view_count", "created_at", "updated_at"]


class ChapterWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Chapter
        fields = [
            "chapter_number", "title", "content",
            "is_premium", "coin_cost", "status", "scheduled_at",
        ]


class ReadingProgressSerializer(serializers.ModelSerializer):
    novel_slug = serializers.CharField(source="novel.slug", read_only=True)
    novel_title = serializers.CharField(source="novel.title", read_only=True)

    class Meta:
        model = ReadingProgress
        fields = [
            "id", "novel", "novel_slug", "novel_title",
            "last_chapter", "progress_pct", "last_read_at",
        ]
        read_only_fields = ["id", "last_read_at"]


class BookmarkSerializer(serializers.ModelSerializer):
    novel_slug = serializers.CharField(source="novel.slug", read_only=True)
    novel_title = serializers.CharField(source="novel.title", read_only=True)

    class Meta:
        model = Bookmark
        fields = ["id", "novel", "novel_slug", "novel_title", "chapter", "note", "created_at"]
        read_only_fields = ["id", "created_at"]


class ReadingHistorySerializer(serializers.ModelSerializer):
    chapter_title = serializers.CharField(source="chapter.title", read_only=True)
    novel_slug = serializers.CharField(source="chapter.novel.slug", read_only=True)
    novel_title = serializers.CharField(source="chapter.novel.title", read_only=True)
    chapter_number = serializers.IntegerField(source="chapter.chapter_number", read_only=True)

    class Meta:
        model = ReadingHistory
        fields = ["id", "chapter", "chapter_title", "chapter_number", "novel_slug", "novel_title", "read_at"]
