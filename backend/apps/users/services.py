from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone

from apps.common.exceptions import NotFoundError, ConflictError
from apps.common.utils import generate_token
from .models import User, EmailVerificationToken, PasswordResetToken


class UserService:

    @staticmethod
    def register(email: str, username: str, password: str) -> User:
        if User.objects.filter(email__iexact=email).exists():
            raise ConflictError("A user with this email already exists.")
        if User.objects.filter(username__iexact=username).exists():
            raise ConflictError("This username is already taken.")
        user = User.objects.create_user(email=email, username=username, password=password)
        UserService.send_verification_email(user)
        return user

    @staticmethod
    def send_verification_email(user: User) -> None:
        token_str = generate_token(64)
        EmailVerificationToken.objects.create(
            user=user,
            token=token_str,
            expires_at=timezone.now() + timedelta(hours=24),
        )
        verification_url = f"{settings.FRONTEND_URL}/verify-email?token={token_str}"
        send_mail(
            subject="Verify your Tales of Mist account",
            message=f"Click to verify: {verification_url}",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=True,
        )

    @staticmethod
    def verify_email(token_str: str) -> User:
        try:
            token_obj = EmailVerificationToken.objects.select_related("user").get(token=token_str)
        except EmailVerificationToken.DoesNotExist:
            raise NotFoundError("Invalid or expired verification token.")
        if not token_obj.is_valid():
            raise ConflictError("This verification token has expired or already been used.")
        token_obj.is_used = True
        token_obj.save(update_fields=["is_used"])
        token_obj.user.is_verified = True
        token_obj.user.save(update_fields=["is_verified"])
        return token_obj.user

    @staticmethod
    def request_password_reset(email: str) -> None:
        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return  # silently return to prevent email enumeration
        token_str = generate_token(64)
        PasswordResetToken.objects.create(
            user=user,
            token=token_str,
            expires_at=timezone.now() + timedelta(hours=2),
        )
        reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token_str}"
        send_mail(
            subject="Reset your Tales of Mist password",
            message=f"Click to reset: {reset_url}",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=True,
        )

    @staticmethod
    def confirm_password_reset(token_str: str, new_password: str) -> User:
        try:
            token_obj = PasswordResetToken.objects.select_related("user").get(token=token_str)
        except PasswordResetToken.DoesNotExist:
            raise NotFoundError("Invalid or expired reset token.")
        if not token_obj.is_valid():
            raise ConflictError("This reset token has expired or already been used.")
        token_obj.is_used = True
        token_obj.save(update_fields=["is_used"])
        user = token_obj.user
        user.set_password(new_password)
        user.save(update_fields=["password"])
        return user
