from django.urls import path

from . import views

# Mounted at /api/v1/admin/
urlpatterns = [
    path("users/<uuid:user_id>/", views.UserManageView.as_view(), name="admin-user"),
    path("users/<uuid:user_id>/ban/", views.UserBanView.as_view(), name="admin-user-ban"),
    path("users/<uuid:user_id>/unban/", views.UserUnbanView.as_view(), name="admin-user-unban"),

    path("novels/<uuid:novel_id>/", views.NovelModerationView.as_view(), name="admin-novel"),

    path("reports/", views.ReportListView.as_view(), name="admin-reports"),
    path("reports/<uuid:report_id>/", views.ReportResolveView.as_view(), name="admin-report-resolve"),

    path("analytics/", views.platform_analytics, name="admin-analytics"),
]
