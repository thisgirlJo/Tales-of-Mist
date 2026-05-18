from django.contrib import admin

from .models import Comment, CommentLike


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ["user", "chapter", "parent", "like_count", "is_pinned", "created_at"]
    list_filter = ["is_pinned", "edited"]
    search_fields = ["content", "user__username"]


@admin.register(CommentLike)
class CommentLikeAdmin(admin.ModelAdmin):
    list_display = ["user", "comment", "created_at"]
