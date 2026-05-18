from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from apps.common.exceptions import ApplicationError
from apps.common.permissions import IsAuthor
from .filters import NovelFilter
from .models import Genre, Novel, Tag
from .serializers import (
    GenreSerializer,
    NovelDetailSerializer,
    NovelListSerializer,
    NovelWriteSerializer,
    TagSerializer,
)
from .services import NovelService


class NovelListCreateView(generics.ListCreateAPIView):
    """GET: list novels with filters. POST: author creates a new novel."""

    queryset = Novel.objects.filter(is_deleted=False).select_related("author").prefetch_related("genres")
    filterset_class = NovelFilter
    search_fields = ["title", "description"]
    ordering_fields = ["created_at", "view_count", "avg_rating", "bookmark_count"]
    ordering = ["-created_at"]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return NovelWriteSerializer
        return NovelListSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthor()]
        return [permissions.AllowAny()]

    def perform_create(self, serializer):
        try:
            novel = NovelService.create(author=self.request.user, **serializer.validated_data)
            serializer.instance = novel
        except ApplicationError as exc:
            raise

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        novel = NovelService.create(author=request.user, **serializer.validated_data)
        out = NovelDetailSerializer(novel)
        return Response(out.data, status=status.HTTP_201_CREATED)


class NovelDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE on /novels/{slug}/."""

    queryset = Novel.objects.filter(is_deleted=False).select_related("author", "translator").prefetch_related("genres", "tags")
    lookup_field = "slug"

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return NovelWriteSerializer
        return NovelDetailSerializer

    def get_permissions(self):
        if self.request.method in ("PATCH", "PUT", "DELETE"):
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def retrieve(self, request, *args, **kwargs):
        novel = self.get_object()
        NovelService.increment_view(novel.slug)
        serializer = self.get_serializer(novel)
        return Response(serializer.data)

    def update(self, request, *args, **kwargs):
        novel = self.get_object()
        serializer = self.get_serializer(novel, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        try:
            updated = NovelService.update(novel, request.user, **serializer.validated_data)
        except ApplicationError as exc:
            return Response({"success": False, "error": exc.message}, status=exc.status_code)
        return Response(NovelDetailSerializer(updated).data)

    def destroy(self, request, *args, **kwargs):
        novel = self.get_object()
        try:
            NovelService.soft_delete(novel, request.user)
        except ApplicationError as exc:
            return Response({"success": False, "error": exc.message}, status=exc.status_code)
        return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def trending_novels(request):
    novels = NovelService.trending(limit=20)
    return Response(NovelListSerializer(novels, many=True).data)


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def featured_novels(request):
    novels = NovelService.featured(limit=10)
    return Response(NovelListSerializer(novels, many=True).data)


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def search_novels(request):
    query = request.query_params.get("q", "").strip()
    novels = NovelService.search(query)[:50]
    return Response(NovelListSerializer(novels, many=True).data)


class GenreListView(generics.ListAPIView):
    queryset = Genre.objects.filter(is_deleted=False)
    serializer_class = GenreSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None


class TagListView(generics.ListAPIView):
    queryset = Tag.objects.filter(is_deleted=False)
    serializer_class = TagSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None
