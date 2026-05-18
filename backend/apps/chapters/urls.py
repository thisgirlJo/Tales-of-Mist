from django.urls import path

from apps.payments.views import ChapterUnlockView
from . import views

# Mounted at /api/v1/novels/<slug>/chapters/
urlpatterns = [
    path("", views.ChapterListCreateView.as_view(), name="chapter-list-create"),
    path("<int:chapter_number>/", views.ChapterDetailView.as_view(), name="chapter-detail"),
    path("<int:chapter_number>/publish/", views.ChapterPublishView.as_view(), name="chapter-publish"),
    path("<int:chapter_number>/unlock/", ChapterUnlockView.as_view(), name="chapter-unlock"),
]
