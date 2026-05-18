from rest_framework import serializers

from apps.users.serializers import UserPublicSerializer
from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    user = UserPublicSerializer(read_only=True)
    is_liked = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = [
            "id", "user", "novel", "content", "rating",
            "like_count", "edited", "is_liked",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "user", "novel", "like_count", "edited", "created_at", "updated_at"]

    def get_is_liked(self, obj) -> bool:
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return obj.likes.filter(user=request.user).exists()


class ReviewCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ["content", "rating"]
