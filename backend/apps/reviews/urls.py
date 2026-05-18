from django.urls import path

from . import views

# Mounted at /api/v1/novels/<slug>/reviews/
urlpatterns = [
    path("", views.ReviewListCreateView.as_view(), name="review-list-create"),
    path("<uuid:review_id>/", views.ReviewDetailView.as_view(), name="review-detail"),
    path("<uuid:review_id>/like/", views.ReviewLikeView.as_view(), name="review-like"),
]
