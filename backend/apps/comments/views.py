from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.chapters.models import Chapter
from .models import Comment, CommentLike
from .serializers import CommentCreateSerializer, CommentSerializer


class CommentListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/v1/chapters/<chapter_id>/comments/"""

    def get_chapter(self) -> Chapter:
        return get_object_or_404(Chapter, pk=self.kwargs["chapter_id"], is_deleted=False)

    def get_queryset(self):
        chapter = self.get_chapter()
        # Top-level comments only (no parent); nested replies fetched on demand
        return (
            Comment.objects.filter(chapter=chapter, parent__isnull=True, is_deleted=False)
            .select_related("user")
            .prefetch_related("likes")
        )

    def get_serializer_class(self):
        if self.request.method == "POST":
            return CommentCreateSerializer
        return CommentSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def create(self, request, *args, **kwargs):
        chapter = self.get_chapter()
        serializer = CommentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        comment = Comment.objects.create(
            user=request.user,
            chapter=chapter,
            **serializer.validated_data,
        )
        return Response(
            CommentSerializer(comment, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class CommentRepliesView(generics.ListAPIView):
    """GET /api/v1/chapters/<chapter_id>/comments/<comment_id>/replies/"""

    serializer_class = CommentSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return (
            Comment.objects.filter(parent_id=self.kwargs["comment_id"], is_deleted=False)
            .select_related("user")
        )


class CommentDetailView(APIView):
    """PATCH/DELETE on a single comment."""

    permission_classes = [permissions.IsAuthenticated]

    def get_comment(self, comment_id) -> Comment:
        return get_object_or_404(Comment, pk=comment_id, is_deleted=False)

    def patch(self, request, chapter_id, comment_id):
        comment = self.get_comment(comment_id)
        if comment.user_id != request.user.id and not request.user.is_moderator_or_above:
            return Response({"error": "Cannot edit another user's comment"}, status=403)
        comment.content = request.data.get("content", comment.content)
        comment.edited = True
        comment.save(update_fields=["content", "edited", "updated_at"])
        return Response(CommentSerializer(comment, context={"request": request}).data)

    def delete(self, request, chapter_id, comment_id):
        comment = self.get_comment(comment_id)
        if comment.user_id != request.user.id and not request.user.is_moderator_or_above:
            return Response({"error": "Cannot delete another user's comment"}, status=403)
        comment.soft_delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CommentLikeView(APIView):
    """POST = like (toggles)."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, chapter_id, comment_id):
        comment = get_object_or_404(Comment, pk=comment_id, is_deleted=False)
        like, created = CommentLike.objects.get_or_create(user=request.user, comment=comment)
        if not created:
            like.delete()
            return Response({"liked": False, "like_count": comment.like_count - 1})
        return Response({"liked": True, "like_count": comment.like_count + 1})
