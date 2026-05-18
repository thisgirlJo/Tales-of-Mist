from django.contrib import admin

from .models import Genre, Novel, Tag


@admin.register(Genre)
class GenreAdmin(admin.ModelAdmin):
    list_display = ["name", "slug"]
    prepopulated_fields = {"slug": ("name",)}
    search_fields = ["name"]


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ["name", "slug"]
    prepopulated_fields = {"slug": ("name",)}
    search_fields = ["name"]


@admin.register(Novel)
class NovelAdmin(admin.ModelAdmin):
    list_display = ["title", "author", "status", "is_premium", "is_featured", "view_count", "chapter_count", "avg_rating"]
    list_filter = ["status", "is_premium", "is_featured"]
    search_fields = ["title", "description", "author__username"]
    prepopulated_fields = {"slug": ("title",)}
    autocomplete_fields = ["author", "translator", "genres", "tags"]
    readonly_fields = ["view_count", "chapter_count", "bookmark_count", "avg_rating", "rating_count", "search_vector"]
