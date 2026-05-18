from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.chapters.models import Chapter
from apps.common.exceptions import ApplicationError
from apps.novels.models import Novel
from .models import CoinBundle, Plan, Subscription, Transaction
from .serializers import (
    CoinBundleSerializer,
    PlanSerializer,
    SubscriptionSerializer,
    TransactionSerializer,
)
from .services import (
    ChapterUnlockService,
    CoinService,
    StripeWebhookService,
    SubscriptionService,
)


class PlanListView(generics.ListAPIView):
    queryset = Plan.objects.filter(is_active=True)
    serializer_class = PlanSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None


class CoinBundleListView(generics.ListAPIView):
    queryset = CoinBundle.objects.filter(is_active=True)
    serializer_class = CoinBundleSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None


class SubscribeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        plan_slug = request.data.get("plan")
        if not plan_slug:
            return Response({"error": "plan is required"}, status=400)
        try:
            checkout_url = SubscriptionService.start_checkout(request.user, plan_slug)
        except ApplicationError as exc:
            return Response({"error": exc.message}, status=exc.status_code)
        return Response({"checkout_url": checkout_url})


class CancelSubscriptionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            sub = SubscriptionService.cancel(request.user)
        except ApplicationError as exc:
            return Response({"error": exc.message}, status=exc.status_code)
        return Response(SubscriptionSerializer(sub).data)


class CurrentSubscriptionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        sub = (
            Subscription.objects.filter(user=request.user)
            .exclude(status=Subscription.Status.EXPIRED)
            .order_by("-created_at")
            .first()
        )
        if not sub:
            return Response({"subscription": None})
        return Response({"subscription": SubscriptionSerializer(sub).data})


class CoinPurchaseView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        bundle_id = request.data.get("bundle_id")
        if not bundle_id:
            return Response({"error": "bundle_id is required"}, status=400)
        try:
            checkout_url = CoinService.buy_coins_checkout(request.user, bundle_id)
        except ApplicationError as exc:
            return Response({"error": exc.message}, status=exc.status_code)
        return Response({"checkout_url": checkout_url})


class TransactionListView(generics.ListAPIView):
    serializer_class = TransactionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Transaction.objects.filter(user=self.request.user)


class ChapterUnlockView(APIView):
    """POST /api/v1/novels/<slug>/chapters/<n>/unlock/"""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, slug, chapter_number):
        chapter = get_object_or_404(
            Chapter,
            novel__slug=slug,
            chapter_number=int(chapter_number),
            is_deleted=False,
        )
        try:
            unlock = ChapterUnlockService.unlock(request.user, chapter)
        except ApplicationError as exc:
            return Response({"error": exc.message}, status=exc.status_code)
        return Response({
            "success": True,
            "unlocked": True,
            "coins_remaining": request.user.coins,
            "unlock_id": str(unlock.id),
        })


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def stripe_webhook(request):
    """Verifies Stripe signature and dispatches to the webhook handler."""
    try:
        event = StripeWebhookService.verify_and_construct_event(
            payload=request.body,
            sig_header=request.META.get("HTTP_STRIPE_SIGNATURE", ""),
        )
    except ApplicationError as exc:
        return Response({"error": exc.message}, status=exc.status_code)
    StripeWebhookService.handle(event)
    return Response({"received": True}, status=status.HTTP_200_OK)
