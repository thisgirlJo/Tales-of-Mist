from django.urls import path

from . import views

urlpatterns = [
    path("", views.NotificationListView.as_view(), name="notification-list"),
    path("read-all/", views.NotificationReadAllView.as_view(), name="notification-read-all"),
    path("<uuid:notif_id>/", views.NotificationDetailView.as_view(), name="notification-detail"),
]
