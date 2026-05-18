from django.urls import include, path

from . import views

urlpatterns = [
    # Static / aggregate routes (must come before <slug:slug>)
    path("trending/", views.trending_novels, name="novel-trending"),
    path("featured/", views.featured_novels, name="novel-featured"),
    path("search/", views.search_novels, name="novel-search"),
    path("genres/", views.GenreListView.as_view(), name="genre-list"),
    path("tags/", views.TagListView.as_view(), name="tag-list"),

    # CRUD
    path("", views.NovelListCreateView.as_view(), name="novel-list-create"),
    path("<slug:slug>/", views.NovelDetailView.as_view(), name="novel-detail"),

    # Nested chapter routes — handled by the chapters app
    path("<slug:slug>/chapters/", include("apps.chapters.urls")),
    path("<slug:slug>/reviews/", include("apps.reviews.urls")),
]
