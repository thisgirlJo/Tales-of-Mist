from django.contrib.postgres.search import SearchQuery, SearchRank
from django.db.models import F

from apps.common.exceptions import NotFoundError, PermissionDeniedError
from .models import Novel


class NovelService:

    @staticmethod
    def create(author, **data) -> Novel:
        genres = data.pop("genres", [])
        tags = data.pop("tags", [])
        novel = Novel.objects.create(author=author, **data)
        if genres:
            novel.genres.set(genres)
        if tags:
            novel.tags.set(tags)
        return novel

    @staticmethod
    def update(novel: Novel, user, **data) -> Novel:
        if novel.author_id != user.id and user.role != "admin":
            raise PermissionDeniedError("You can only edit your own novels.")
        genres = data.pop("genres", None)
        tags = data.pop("tags", None)
        for attr, value in data.items():
            setattr(novel, attr, value)
        novel.save()
        if genres is not None:
            novel.genres.set(genres)
        if tags is not None:
            novel.tags.set(tags)
        return novel

    @staticmethod
    def soft_delete(novel: Novel, user) -> None:
        if novel.author_id != user.id and user.role != "admin":
            raise PermissionDeniedError("You can only delete your own novels.")
        novel.soft_delete()

    @staticmethod
    def increment_view(slug: str) -> None:
        Novel.objects.filter(slug=slug).update(view_count=F("view_count") + 1)

    @staticmethod
    def search(query: str):
        if not query:
            return Novel.objects.none()
        search_q = SearchQuery(query)
        return (
            Novel.objects.filter(is_deleted=False, search_vector=search_q)
            .annotate(rank=SearchRank(F("search_vector"), search_q))
            .order_by("-rank")
        )

    @staticmethod
    def trending(limit: int = 20):
        # Simple trending: weighted blend of view + bookmark counts
        return (
            Novel.objects.filter(is_deleted=False)
            .order_by("-bookmark_count", "-view_count")[:limit]
        )

    @staticmethod
    def featured(limit: int = 10):
        return Novel.objects.filter(is_deleted=False, is_featured=True)[:limit]
