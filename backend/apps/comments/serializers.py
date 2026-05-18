from rest_framework import serializers

from apps.users.serializers import UserPublicSerializer
from .models import Comment


class CommentSerializer(serializers.ModelSerializer):
    user = UserPublicSerializer(read_only=True)
    reply_count = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = [
            "id", "user", "chapter", "parent", "content",
            "like_count", "is_pinned", "edited",
            "reply_count", "is_liked",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "user", "chapter", "like_count", "edited", "created_at", "updated_at"]

    def get_reply_count(self, obj) -> int:
        return obj.replies.count()

    def get_is_liked(self, obj) -> bool:
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return obj.likes.filter(user=request.user).exists()


class CommentCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Comment
        fields = ["content", "parent"]
