from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView, TokenBlacklistView

from .views import (
    AvatarUploadView,
    CustomTokenObtainPairView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    ProfileView,
    RegisterView,
    VerifyEmailView,
)

urlpatterns = [
    # Registration & verification
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("verify-email/", VerifyEmailView.as_view(), name="auth-verify-email"),

    # JWT token endpoints
    path("login/", CustomTokenObtainPairView.as_view(), name="auth-login"),
    path("logout/", TokenBlacklistView.as_view(), name="auth-logout"),
    path("token/refresh/", TokenRefreshView.as_view(), name="auth-token-refresh"),

    # Password reset
    path("password/reset/", PasswordResetRequestView.as_view(), name="auth-password-reset"),
    path("password/reset/confirm/", PasswordResetConfirmView.as_view(), name="auth-password-reset-confirm"),

    # Profile
    path("profile/", ProfileView.as_view(), name="auth-profile"),
    path("avatar/", AvatarUploadView.as_view(), name="auth-avatar"),
]
