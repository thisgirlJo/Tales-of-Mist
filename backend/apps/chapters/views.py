from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import ApplicationError
from apps.common.permissions import IsAuthor
from apps.novels.models import Novel
from .models import Bookmark, Chapter, ReadingHistory, ReadingProgress
from .serializers import (
    BookmarkSerializer,
    ChapterDetailSerializer,
    ChapterListSerializer,
    ChapterWriteSerializer,
    ReadingHistorySerializer,
    ReadingProgressSerializer,
)
from .services import ChapterService, ReadingService


# ── Nested under /api/v1/novels/<slug>/chapters/ ─────────────────────────────
class ChapterListCreateView(generics.ListCreateAPIView):
    """List chapters for a novel (public). POST: author creates a chapter."""

    def get_novel(self) -> Novel:
        return get_object_or_404(Novel, slug=self.kwargs["slug"], is_deleted=False)

    def get_queryset(self):
        novel = self.get_novel()
        qs = Chapter.objects.filter(novel=novel, is_deleted=False)
        # Public users only see published chapters
        if not (self.request.user.is_authenticated and (
            self.request.user.id == novel.author_id or self.request.user.role == "admin"
        )):
            qs = qs.filter(status=Chapter.Status.PUBLISHED)
        return qs.order_by("chapter_number")

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ChapterWriteSerializer
        return ChapterListSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthor()]
        return [permissions.AllowAny()]

    def create(self, request, *args, **kwargs):
        novel = self.get_novel()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            chapter = ChapterService.create(novel=novel, user=request.user, **serializer.validated_data)
        except ApplicationError as exc:
            return Response({"success": False, "error": exc.message}, status=exc.status_code)
        return Response(ChapterDetailSerializer(chapter).data, status=status.HTTP_201_CREATED)


class ChapterDetailView(APIView):
    """GET/PATCH/DELETE on a single chapter."""

    def get_permissions(self):
        if self.request.method in ("PATCH", "PUT", "DELETE"):
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get(self, request, slug, chapter_number):
        try:
            chapter = ChapterService.get_for_reader(slug, int(chapter_number), request.user)
        except ApplicationError as exc:
            return Response({"success": False, "error": exc.message}, status=exc.status_code)
        return Response(ChapterDetailSerializer(chapter).data)

    def patch(self, request, slug, chapter_number):
        chapter = get_object_or_404(
            Chapter, novel__slug=slug, chapter_number=int(chapter_number), is_deleted=False
        )
        serializer = ChapterWriteSerializer(chapter, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        try:
            updated = ChapterService.update(chapter, request.user, **serializer.validated_data)
        except ApplicationError as exc:
            return Response({"success": False, "error": exc.message}, status=exc.status_code)
        return Response(ChapterDetailSerializer(updated).data)

    def delete(self, request, slug, chapter_number):
        chapter = get_object_or_404(
            Chapter, novel__slug=slug, chapter_number=int(chapter_number), is_deleted=False
        )
        try:
            ChapterService.soft_delete(chapter, request.user)
        except ApplicationError as exc:
            return Response({"success": False, "error": exc.message}, status=exc.status_code)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ChapterPublishView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, slug, chapter_number):
        chapter = get_object_or_404(
            Chapter, novel__slug=slug, chapter_number=int(chapter_number), is_deleted=False
        )
        try:
            updated = ChapterService.publish(chapter, request.user)
        except ApplicationError as exc:
            return Response({"success": False, "error": exc.message}, status=exc.status_code)
        return Response(ChapterDetailSerializer(updated).data)


# ── /api/v1/reading/ endpoints ───────────────────────────────────────────────
class ReadingProgressListView(generics.ListAPIView):
    serializer_class = ReadingProgressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ReadingProgress.objects.filter(user=self.request.user).select_related("novel", "last_chapter")


class ReadingProgressUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, novel_slug):
        novel = get_object_or_404(Novel, slug=novel_slug, is_deleted=False)
        chapter_id = request.data.get("last_chapter")
        progress_pct = request.data.get("progress_pct", 0)
        last_chapter = None
        if chapter_id:
            last_chapter = get_object_or_404(Chapter, pk=chapter_id, novel=novel)
        progress = ReadingService.update_progress(
            user=request.user, novel=novel, last_chapter=last_chapter, progress_pct=progress_pct
        )
        return Response(ReadingProgressSerializer(progress).data)


class BookmarkListCreateView(generics.ListCreateAPIView):
    serializer_class = BookmarkSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Bookmark.objects.filter(user=self.request.user).select_related("novel", "chapter")

    def create(self, request, *args, **kwargs):
        novel_id = request.data.get("novel")
        chapter_id = request.data.get("chapter")
        note = request.data.get("note", "")
        novel = get_object_or_404(Novel, pk=novel_id, is_deleted=False)
        chapter = None
        if chapter_id:
            chapter = get_object_or_404(Chapter, pk=chapter_id, novel=novel)
        bookmark = ReadingService.add_bookmark(request.user, novel, chapter, note)
        return Response(BookmarkSerializer(bookmark).data, status=status.HTTP_201_CREATED)


class BookmarkDeleteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, novel_slug):
        novel = get_object_or_404(Novel, slug=novel_slug, is_deleted=False)
        ReadingService.remove_bookmark(request.user, novel)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ReadingHistoryListView(generics.ListAPIView):
    serializer_class = ReadingHistorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            ReadingHistory.objects.filter(user=self.request.user)
            .select_related("chapter", "chapter__novel")
            .order_by("-read_at")[:200]
        )
