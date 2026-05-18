from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)

urlpatterns = [
    # Django admin at a non-default path
    path("tome-admin/", admin.site.urls),

    # API v1
    path("api/v1/auth/", include("apps.users.urls")),
    path("api/v1/novels/", include("apps.novels.urls")),
    path("api/v1/chapters/<uuid:chapter_id>/comments/", include("apps.comments.urls")),
    path("api/v1/reading/", include("apps.chapters.urls_reading")),
    path("api/v1/payments/", include("apps.payments.urls")),
    path("api/v1/notifications/", include("apps.notifications.urls")),
    path("api/v1/", include("apps.common.urls")),
    path("api/v1/admin/", include("apps.analytics.urls")),

    # OpenAPI schema & interactive docs
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/schema/swagger-ui/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/schema/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]

if settings.DEBUG:
    import debug_toolbar  # noqa: F401
    urlpatterns += [path("__debug__/", include("debug_toolbar.urls"))]
