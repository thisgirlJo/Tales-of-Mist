from datetime import timedelta

from django.db.models import Count, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.chapters.models import Chapter
from apps.common.permissions import IsAdmin, IsModerator
from apps.common.report_models import Report
from apps.novels.models import Novel
from apps.users.models import User
from apps.payments.models import Transaction


class UserManageView(APIView):
    """GET/PATCH/DELETE on a single user. Admin only."""

    permission_classes = [IsAdmin]

    def get(self, request, user_id):
        user = get_object_or_404(User, pk=user_id)
        return Response({
            "id": str(user.id),
            "email": user.email,
            "username": user.username,
            "role": user.role,
            "is_active": user.is_active,
            "is_verified": user.is_verified,
            "coins": user.coins,
            "created_at": user.created_at,
        })

    def patch(self, request, user_id):
        user = get_object_or_404(User, pk=user_id)
        for field in ("role", "is_active", "is_verified"):
            if field in request.data:
                setattr(user, field, request.data[field])
        user.save()
        return Response({"success": True})


class UserBanView(APIView):
    """PATCH /admin/users/<id>/ban/ — moderators+admins"""

    permission_classes = [IsModerator]

    def patch(self, request, user_id):
        user = get_object_or_404(User, pk=user_id)
        user.is_active = False
        user.save(update_fields=["is_active", "updated_at"])
        return Response({"success": True, "banned": user.username})


class UserUnbanView(APIView):
    permission_classes = [IsModerator]

    def patch(self, request, user_id):
        user = get_object_or_404(User, pk=user_id)
        user.is_active = True
        user.save(update_fields=["is_active", "updated_at"])
        return Response({"success": True, "unbanned": user.username})


class NovelModerationView(APIView):
    """PATCH /admin/novels/<id>/ — feature/unfeature, soft-delete"""

    permission_classes = [IsModerator]

    def patch(self, request, novel_id):
        novel = get_object_or_404(Novel, pk=novel_id)
        if "is_featured" in request.data:
            novel.is_featured = bool(request.data["is_featured"])
        if request.data.get("soft_delete"):
            novel.soft_delete()
        else:
            novel.save()
        return Response({"success": True})


class ReportListView(generics.ListAPIView):
    """GET /admin/reports/ — list pending reports"""

    permission_classes = [IsModerator]
    pagination_class = None

    def list(self, request, *args, **kwargs):
        qs = Report.objects.filter(is_deleted=False).order_by("-created_at")
        status_filter = request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)
        data = [
            {
                "id": str(r.id),
                "content_type": r.content_type,
                "content_id": str(r.content_id),
                "reason": r.reason,
                "description": r.description,
                "status": r.status,
                "reporter_id": str(r.reporter_id) if r.reporter_id else None,
                "created_at": r.created_at,
            }
            for r in qs[:100]
        ]
        return Response({"count": len(data), "results": data})


class ReportResolveView(APIView):
    """PATCH /admin/reports/<id>/ — resolve or dismiss"""

    permission_classes = [IsModerator]

    def patch(self, request, report_id):
        report = get_object_or_404(Report, pk=report_id, is_deleted=False)
        new_status = request.data.get("status")
        if new_status not in (Report.Status.RESOLVED, Report.Status.DISMISSED):
            return Response({"error": "Invalid status"}, status=400)
        report.status = new_status
        report.resolved_by = request.user
        report.save()
        return Response({"success": True})


@api_view(["GET"])
@permission_classes([IsAdmin])
def platform_analytics(request):
    """Aggregate platform-wide stats. Admin only."""
    now = timezone.now()
    last_30 = now - timedelta(days=30)
    last_24h = now - timedelta(hours=24)

    return Response({
        "users": {
            "total": User.objects.count(),
            "active": User.objects.filter(is_active=True).count(),
            "verified": User.objects.filter(is_verified=True).count(),
            "new_30d": User.objects.filter(created_at__gte=last_30).count(),
            "new_24h": User.objects.filter(created_at__gte=last_24h).count(),
            "by_role": list(User.objects.values("role").annotate(count=Count("id"))),
        },
        "novels": {
            "total": Novel.objects.filter(is_deleted=False).count(),
            "featured": Novel.objects.filter(is_featured=True, is_deleted=False).count(),
            "premium": Novel.objects.filter(is_premium=True, is_deleted=False).count(),
            "by_status": list(
                Novel.objects.filter(is_deleted=False)
                .values("status").annotate(count=Count("id"))
            ),
            "total_views": Novel.objects.aggregate(total=Sum("view_count"))["total"] or 0,
        },
        "chapters": {
            "total": Chapter.objects.filter(is_deleted=False).count(),
            "premium": Chapter.objects.filter(is_premium=True, is_deleted=False).count(),
        },
        "revenue": {
            "total_cents": Transaction.objects.filter(
                status=Transaction.Status.COMPLETED
            ).aggregate(s=Sum("amount_cents"))["s"] or 0,
            "transactions_30d": Transaction.objects.filter(
                created_at__gte=last_30, status=Transaction.Status.COMPLETED
            ).count(),
        },
        "reports": {
            "pending": Report.objects.filter(status=Report.Status.PENDING).count(),
        },
    })
