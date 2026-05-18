from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import ConflictError
from apps.novels.models import Novel
from .models import Review, ReviewLike
from .serializers import ReviewCreateSerializer, ReviewSerializer


class ReviewListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/v1/novels/<slug>/reviews/"""

    def get_novel(self) -> Novel:
        return get_object_or_404(Novel, slug=self.kwargs["slug"], is_deleted=False)

    def get_queryset(self):
        return (
            Review.objects.filter(novel=self.get_novel(), is_deleted=False)
            .select_related("user")
            .prefetch_related("likes")
        )

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ReviewCreateSerializer
        return ReviewSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def create(self, request, *args, **kwargs):
        novel = self.get_novel()
        if Review.objects.filter(user=request.user, novel=novel, is_deleted=False).exists():
            return Response(
                {"success": False, "error": "You have already reviewed this novel."},
                status=status.HTTP_409_CONFLICT,
            )
        serializer = ReviewCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review = Review.objects.create(user=request.user, novel=novel, **serializer.validated_data)
        return Response(
            ReviewSerializer(review, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class ReviewDetailView(APIView):
    """PATCH/DELETE on a single review."""

    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, slug, review_id):
        review = get_object_or_404(Review, pk=review_id, is_deleted=False)
        if review.user_id != request.user.id and not request.user.is_moderator_or_above:
            return Response({"error": "Cannot edit another user's review"}, status=403)
        review.content = request.data.get("content", review.content)
        if "rating" in request.data:
            review.rating = request.data["rating"]
        review.edited = True
        review.save()
        return Response(ReviewSerializer(review, context={"request": request}).data)

    def delete(self, request, slug, review_id):
        review = get_object_or_404(Review, pk=review_id, is_deleted=False)
        if review.user_id != request.user.id and not request.user.is_moderator_or_above:
            return Response({"error": "Cannot delete another user's review"}, status=403)
        review.delete()  # hard delete so signal recomputes rating
        return Response(status=status.HTTP_204_NO_CONTENT)


class ReviewLikeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, slug, review_id):
        review = get_object_or_404(Review, pk=review_id, is_deleted=False)
        like, created = ReviewLike.objects.get_or_create(user=request.user, review=review)
        if not created:
            like.delete()
            return Response({"liked": False, "like_count": review.like_count - 1})
        return Response({"liked": True, "like_count": review.like_count + 1})
