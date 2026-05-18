from django.urls import path

from . import views

# Mounted at /api/v1/reading/
urlpatterns = [
    path("progress/", views.ReadingProgressListView.as_view(), name="reading-progress-list"),
    path("progress/<slug:novel_slug>/", views.ReadingProgressUpdateView.as_view(), name="reading-progress-update"),
    path("bookmarks/", views.BookmarkListCreateView.as_view(), name="bookmark-list"),
    path("bookmarks/<slug:novel_slug>/", views.BookmarkDeleteView.as_view(), name="bookmark-delete"),
    path("history/", views.ReadingHistoryListView.as_view(), name="reading-history"),
]
