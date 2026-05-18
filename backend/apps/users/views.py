from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from apps.common.exceptions import ApplicationError
from .serializers import (
    AvatarUploadSerializer,
    CustomTokenObtainPairSerializer,
    EmailVerifySerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    UserSerializer,
)
from .services import UserService


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user = UserService.register(
                email=serializer.validated_data["email"],
                username=serializer.validated_data["username"],
                password=serializer.validated_data["password"],
            )
        except ApplicationError as exc:
            return Response(
                {"success": False, "error": exc.message},
                status=exc.status_code,
            )
        return Response(
            {"success": True, "message": "Account created. Please verify your email."},
            status=status.HTTP_201_CREATED,
        )


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = EmailVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            UserService.verify_email(serializer.validated_data["token"])
        except ApplicationError as exc:
            return Response({"success": False, "error": exc.message}, status=exc.status_code)
        return Response({"success": True, "message": "Email verified successfully."})


class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        UserService.request_password_reset(serializer.validated_data["email"])
        # Always return 200 to prevent email enumeration
        return Response({"success": True, "message": "If that email exists, a reset link has been sent."})


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            UserService.confirm_password_reset(
                token_str=serializer.validated_data["token"],
                new_password=serializer.validated_data["new_password"],
            )
        except ApplicationError as exc:
            return Response({"success": False, "error": exc.message}, status=exc.status_code)
        return Response({"success": True, "message": "Password reset successfully."})


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class AvatarUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = AvatarUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = request.user.profile
        # In dev, just store the URL; Cloudinary storage handles it via DEFAULT_FILE_STORAGE
        profile.avatar_url = request.build_absolute_uri(
            serializer.validated_data["avatar"].url
        ) if hasattr(serializer.validated_data["avatar"], "url") else ""
        profile.save(update_fields=["avatar_url"])
        return Response({"success": True, "avatar_url": profile.avatar_url})
