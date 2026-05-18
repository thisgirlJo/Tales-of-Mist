from rest_framework import serializers

from apps.users.serializers import UserPublicSerializer
from .models import Genre, Novel, Tag


class GenreSerializer(serializers.ModelSerializer):
    class Meta:
        model = Genre
        fields = ["id", "name", "slug", "description"]
        read_only_fields = ["id", "slug"]


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ["id", "name", "slug"]
        read_only_fields = ["id", "slug"]


class NovelListSerializer(serializers.ModelSerializer):
    author = UserPublicSerializer(read_only=True)
    genres = GenreSerializer(many=True, read_only=True)

    class Meta:
        model = Novel
        fields = [
            "id", "title", "slug", "description", "cover_url",
            "author", "status", "is_premium", "is_featured",
            "view_count", "chapter_count", "bookmark_count",
            "avg_rating", "rating_count", "genres",
            "created_at", "updated_at",
        ]


class NovelDetailSerializer(NovelListSerializer):
    translator = UserPublicSerializer(read_only=True)
    tags = TagSerializer(many=True, read_only=True)

    class Meta(NovelListSerializer.Meta):
        fields = NovelListSerializer.Meta.fields + ["translator", "tags"]


class NovelWriteSerializer(serializers.ModelSerializer):
    genre_ids = serializers.PrimaryKeyRelatedField(
        queryset=Genre.objects.all(), source="genres", many=True, required=False, write_only=True
    )
    tag_ids = serializers.PrimaryKeyRelatedField(
        queryset=Tag.objects.all(), source="tags", many=True, required=False, write_only=True
    )

    class Meta:
        model = Novel
        fields = [
            "title", "description", "cover_url",
            "translator", "status", "is_premium",
            "genre_ids", "tag_ids",
        ]
