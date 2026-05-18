from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsReader(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)


class IsAuthor(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ("author", "translator", "admin")
        )


class IsTranslator(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ("translator", "admin")
        )


class IsModerator(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ("moderator", "admin")
        )


class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == "admin"
        )


class IsOwnerOrReadOnly(BasePermission):
    """Object-level: allow owner to write, others read-only."""

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        return obj.author_id == request.user.id or request.user.role == "admin"


class IsOwnerOrModerator(BasePermission):
    """Object-level: allow owner or moderators to mutate."""

    owner_field = "user_id"

    def has_object_permission(self, request, view, obj):
        if request.user.role in ("moderator", "admin"):
            return True
        return str(getattr(obj, self.owner_field, None)) == str(request.user.id)
