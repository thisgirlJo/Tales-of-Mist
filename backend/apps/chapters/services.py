from django.db.models import F
from django.utils import timezone

from apps.common.exceptions import ConflictError, NotFoundError, PaymentError, PermissionDeniedError
from apps.novels.models import Novel
from .models import Bookmark, Chapter, ReadingHistory, ReadingProgress


class ChapterService:

    @staticmethod
    def create(novel: Novel, user, **data) -> Chapter:
        if novel.author_id != user.id and user.role != "admin":
            raise PermissionDeniedError("Only the novel's author can add chapters.")
        chapter_number = data.get("chapter_number")
        if Chapter.objects.filter(novel=novel, chapter_number=chapter_number).exists():
            raise ConflictError(f"Chapter {chapter_number} already exists for this novel.")

        if data.get("status") == Chapter.Status.PUBLISHED and not data.get("published_at"):
            data["published_at"] = timezone.now()

        return Chapter.objects.create(novel=novel, **data)

    @staticmethod
    def update(chapter: Chapter, user, **data) -> Chapter:
        if chapter.novel.author_id != user.id and user.role != "admin":
            raise PermissionDeniedError("You can only edit your own chapters.")
        # Auto-set published_at when transitioning to published
        if data.get("status") == Chapter.Status.PUBLISHED and not chapter.published_at:
            data["published_at"] = timezone.now()
        for attr, value in data.items():
            setattr(chapter, attr, value)
        chapter.save()
        return chapter

    @staticmethod
    def soft_delete(chapter: Chapter, user) -> None:
        if chapter.novel.author_id != user.id and user.role != "admin":
            raise PermissionDeniedError("You can only delete your own chapters.")
        chapter.soft_delete()

    @staticmethod
    def get_for_reader(slug: str, chapter_number: int, user) -> Chapter:
        try:
            chapter = Chapter.objects.select_related("novel").get(
                novel__slug=slug,
                chapter_number=chapter_number,
                is_deleted=False,
            )
        except Chapter.DoesNotExist:
            raise NotFoundError("Chapter not found.")

        # Author/admin can always read drafts; others only see published
        is_owner = user.is_authenticated and (chapter.novel.author_id == user.id or user.role == "admin")
        if chapter.status != Chapter.Status.PUBLISHED and not is_owner:
            raise NotFoundError("Chapter not found.")

        # Premium gate
        if chapter.is_premium and not is_owner:
            if not user.is_authenticated:
                raise PaymentError("This chapter requires unlocking. Please log in.")
            from apps.payments.models import ChapterUnlock  # local import to avoid cycle
            unlocked = ChapterUnlock.objects.filter(user=user, chapter=chapter).exists()
            if not unlocked:
                raise PaymentError("This is a premium chapter. Please unlock it first.")

        # Bump view count and append to history
        Chapter.objects.filter(pk=chapter.pk).update(view_count=F("view_count") + 1)
        if user.is_authenticated:
            ReadingHistory.objects.create(user=user, chapter=chapter)

        return chapter

    @staticmethod
    def publish(chapter: Chapter, user) -> Chapter:
        if chapter.novel.author_id != user.id and user.role != "admin":
            raise PermissionDeniedError("Only the author can publish.")
        chapter.status = Chapter.Status.PUBLISHED
        chapter.published_at = timezone.now()
        chapter.save(update_fields=["status", "published_at", "updated_at"])
        return chapter


class ReadingService:

    @staticmethod
    def update_progress(user, novel: Novel, last_chapter: Chapter | None, progress_pct: float) -> ReadingProgress:
        progress, _ = ReadingProgress.objects.update_or_create(
            user=user,
            novel=novel,
            defaults={"last_chapter": last_chapter, "progress_pct": progress_pct},
        )
        return progress

    @staticmethod
    def add_bookmark(user, novel: Novel, chapter: Chapter | None = None, note: str = "") -> Bookmark:
        bookmark, created = Bookmark.objects.get_or_create(
            user=user, novel=novel, defaults={"chapter": chapter, "note": note}
        )
        if not created:
            bookmark.chapter = chapter
            bookmark.note = note
            bookmark.save(update_fields=["chapter", "note", "updated_at"])
        return bookmark

    @staticmethod
    def remove_bookmark(user, novel: Novel) -> None:
        Bookmark.objects.filter(user=user, novel=novel).delete()
