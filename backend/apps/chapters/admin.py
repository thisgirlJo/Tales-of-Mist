from django.contrib import admin

from .models import Bookmark, Chapter, ReadingHistory, ReadingProgress


@admin.register(Chapter)
class ChapterAdmin(admin.ModelAdmin):
    list_display = ["novel", "chapter_number", "title", "status", "is_premium", "view_count"]
    list_filter = ["status", "is_premium"]
    search_fields = ["title", "novel__title"]
    autocomplete_fields = ["novel"]
    readonly_fields = ["word_count", "view_count"]


@admin.register(ReadingProgress)
class ReadingProgressAdmin(admin.ModelAdmin):
    list_display = ["user", "novel", "progress_pct", "last_read_at"]
    search_fields = ["user__username", "novel__title"]


@admin.register(Bookmark)
class BookmarkAdmin(admin.ModelAdmin):
    list_display = ["user", "novel", "chapter", "created_at"]
    search_fields = ["user__username", "novel__title"]


@admin.register(ReadingHistory)
class ReadingHistoryAdmin(admin.ModelAdmin):
    list_display = ["user", "chapter", "read_at"]
    search_fields = ["user__username", "chapter__title"]
