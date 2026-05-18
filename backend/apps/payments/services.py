from django.conf import settings
from django.db import transaction as db_transaction
from django.utils import timezone

import stripe

from apps.common.exceptions import ConflictError, NotFoundError, PaymentError
from apps.chapters.models import Chapter
from apps.users.models import User
from .models import ChapterUnlock, CoinBundle, Plan, Subscription, Transaction

stripe.api_key = settings.STRIPE_SECRET_KEY


class StripeService:
    """Thin wrapper for Stripe SDK calls."""

    @staticmethod
    def get_or_create_customer(user: User) -> str:
        existing = Subscription.objects.filter(user=user).exclude(stripe_customer_id="").first()
        if existing:
            return existing.stripe_customer_id
        if not settings.STRIPE_SECRET_KEY:
            return f"local_{user.id}"
        customer = stripe.Customer.create(
            email=user.email,
            metadata={"user_id": str(user.id), "username": user.username},
        )
        return customer.id

    @staticmethod
    def create_checkout_session(user: User, *, mode: str, price_id: str, success_url: str, cancel_url: str, metadata: dict | None = None) -> str:
        if not settings.STRIPE_SECRET_KEY:
            raise PaymentError("Stripe is not configured.")
        customer_id = StripeService.get_or_create_customer(user)
        session = stripe.checkout.Session.create(
            customer=customer_id,
            mode=mode,  # "subscription" or "payment"
            line_items=[{"price": price_id, "quantity": 1}],
            success_url=success_url,
            cancel_url=cancel_url,
            metadata={"user_id": str(user.id), **(metadata or {})},
        )
        return session.url


class SubscriptionService:

    @staticmethod
    def start_checkout(user: User, plan_slug: str) -> str:
        try:
            plan = Plan.objects.get(slug=plan_slug, is_active=True)
        except Plan.DoesNotExist:
            raise NotFoundError("Subscription plan not found.")
        if not plan.stripe_price_id:
            raise PaymentError("This plan is not configured for payment.")
        return StripeService.create_checkout_session(
            user,
            mode="subscription",
            price_id=plan.stripe_price_id,
            success_url=f"{settings.FRONTEND_URL}/account?session=success",
            cancel_url=f"{settings.FRONTEND_URL}/pricing?session=cancelled",
            metadata={"plan_slug": plan.slug},
        )

    @staticmethod
    def cancel(user: User) -> Subscription:
        sub = Subscription.objects.filter(
            user=user, status=Subscription.Status.ACTIVE
        ).first()
        if not sub:
            raise NotFoundError("No active subscription found.")
        if settings.STRIPE_SECRET_KEY and sub.stripe_subscription_id:
            stripe.Subscription.modify(sub.stripe_subscription_id, cancel_at_period_end=True)
        sub.cancel_at_period_end = True
        sub.save(update_fields=["cancel_at_period_end", "updated_at"])
        return sub


class CoinService:

    @staticmethod
    def buy_coins_checkout(user: User, bundle_id: str) -> str:
        try:
            bundle = CoinBundle.objects.get(pk=bundle_id, is_active=True)
        except CoinBundle.DoesNotExist:
            raise NotFoundError("Coin bundle not found.")
        if not bundle.stripe_price_id:
            raise PaymentError("This coin bundle is not configured for payment.")
        return StripeService.create_checkout_session(
            user,
            mode="payment",
            price_id=bundle.stripe_price_id,
            success_url=f"{settings.FRONTEND_URL}/account?session=coins",
            cancel_url=f"{settings.FRONTEND_URL}/pricing?session=cancelled",
            metadata={"bundle_id": str(bundle.id), "coins": str(bundle.coins)},
        )


class ChapterUnlockService:

    @staticmethod
    @db_transaction.atomic
    def unlock(user: User, chapter: Chapter) -> ChapterUnlock:
        if not chapter.is_premium:
            raise ConflictError("This chapter is not premium.")

        existing = ChapterUnlock.objects.filter(user=user, chapter=chapter).first()
        if existing:
            return existing

        cost = chapter.coin_cost
        # Lock the user row to safely deduct coins
        user_locked = User.objects.select_for_update().get(pk=user.pk)
        if user_locked.coins < cost:
            raise PaymentError(
                f"Not enough coins. Need {cost}, you have {user_locked.coins}."
            )

        user_locked.coins -= cost
        user_locked.save(update_fields=["coins", "updated_at"])

        txn = Transaction.objects.create(
            user=user_locked,
            type=Transaction.Type.CHAPTER_UNLOCK,
            amount_cents=0,
            coins_delta=-cost,
            status=Transaction.Status.COMPLETED,
            metadata={"chapter_id": str(chapter.id), "novel_id": str(chapter.novel_id)},
        )

        return ChapterUnlock.objects.create(
            user=user_locked,
            chapter=chapter,
            coins_spent=cost,
            transaction=txn,
        )


class StripeWebhookService:
    """Handles incoming Stripe webhook events. Idempotent."""

    @staticmethod
    def verify_and_construct_event(payload: bytes, sig_header: str):
        if not settings.STRIPE_WEBHOOK_SECRET:
            raise PaymentError("Webhook secret not configured.")
        try:
            return stripe.Webhook.construct_event(
                payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
            )
        except (ValueError, stripe.error.SignatureVerificationError) as exc:
            raise PaymentError(f"Invalid webhook payload: {exc}")

    @staticmethod
    def handle(event: dict) -> None:
        event_type = event.get("type", "")
        data = event.get("data", {}).get("object", {})

        if event_type == "checkout.session.completed":
            StripeWebhookService._on_checkout_completed(data)
        elif event_type == "customer.subscription.updated":
            StripeWebhookService._on_subscription_updated(data)
        elif event_type == "customer.subscription.deleted":
            StripeWebhookService._on_subscription_deleted(data)
        elif event_type == "invoice.payment_succeeded":
            StripeWebhookService._on_invoice_paid(data)

    @staticmethod
    def _on_checkout_completed(session: dict) -> None:
        metadata = session.get("metadata") or {}
        user_id = metadata.get("user_id")
        if not user_id:
            return
        user = User.objects.filter(pk=user_id).first()
        if not user:
            return

        # Coin bundle purchase
        if session.get("mode") == "payment" and "coins" in metadata:
            coins = int(metadata.get("coins") or 0)
            user.coins = (user.coins or 0) + coins
            user.save(update_fields=["coins", "updated_at"])
            Transaction.objects.create(
                user=user,
                type=Transaction.Type.COIN_PURCHASE,
                amount_cents=session.get("amount_total") or 0,
                currency=(session.get("currency") or "usd").upper(),
                coins_delta=coins,
                status=Transaction.Status.COMPLETED,
                stripe_payment_intent_id=session.get("payment_intent") or "",
                metadata=metadata,
            )

        # Subscription start
        if session.get("mode") == "subscription":
            plan_slug = metadata.get("plan_slug")
            plan = Plan.objects.filter(slug=plan_slug).first() if plan_slug else None
            if plan:
                Subscription.objects.update_or_create(
                    user=user,
                    plan=plan,
                    defaults={
                        "status": Subscription.Status.ACTIVE,
                        "stripe_customer_id": session.get("customer") or "",
                        "stripe_subscription_id": session.get("subscription") or "",
                    },
                )

    @staticmethod
    def _on_subscription_updated(data: dict) -> None:
        sub_id = data.get("id")
        sub = Subscription.objects.filter(stripe_subscription_id=sub_id).first()
        if not sub:
            return
        sub.status = data.get("status", sub.status)
        sub.cancel_at_period_end = bool(data.get("cancel_at_period_end"))
        period_end = data.get("current_period_end")
        period_start = data.get("current_period_start")
        if period_end:
            sub.current_period_end = timezone.datetime.fromtimestamp(
                period_end, tz=timezone.get_current_timezone()
            )
        if period_start:
            sub.current_period_start = timezone.datetime.fromtimestamp(
                period_start, tz=timezone.get_current_timezone()
            )
        sub.save()

    @staticmethod
    def _on_subscription_deleted(data: dict) -> None:
        sub_id = data.get("id")
        Subscription.objects.filter(stripe_subscription_id=sub_id).update(
            status=Subscription.Status.CANCELLED
        )

    @staticmethod
    def _on_invoice_paid(data: dict) -> None:
        sub_id = data.get("subscription")
        if not sub_id:
            return
        sub = Subscription.objects.filter(stripe_subscription_id=sub_id).first()
        if not sub:
            return
        # Grant the plan's coin allowance
        if sub.plan.coin_grant > 0:
            user = sub.user
            user.coins = (user.coins or 0) + sub.plan.coin_grant
            user.save(update_fields=["coins", "updated_at"])
            Transaction.objects.create(
                user=user,
                type=Transaction.Type.SUBSCRIPTION,
                amount_cents=data.get("amount_paid") or 0,
                currency=(data.get("currency") or "usd").upper(),
                coins_delta=sub.plan.coin_grant,
                status=Transaction.Status.COMPLETED,
                metadata={"plan": sub.plan.slug},
            )
