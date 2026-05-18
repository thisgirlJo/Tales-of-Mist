from django.urls import path

from . import views

# Mounted at /api/v1/chapters/<chapter_id>/comments/
urlpatterns = [
    path("", views.CommentListCreateView.as_view(), name="comment-list-create"),
    path("<uuid:comment_id>/", views.CommentDetailView.as_view(), name="comment-detail"),
    path("<uuid:comment_id>/replies/", views.CommentRepliesView.as_view(), name="comment-replies"),
    path("<uuid:comment_id>/like/", views.CommentLikeView.as_view(), name="comment-like"),
]
