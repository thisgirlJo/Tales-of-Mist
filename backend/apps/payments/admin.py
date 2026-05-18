from django.contrib import admin

from .models import ChapterUnlock, CoinBundle, Plan, Subscription, Transaction


@admin.register(Plan)
class PlanAdmin(admin.ModelAdmin):
    list_display = ["name", "interval", "price_cents", "coin_grant", "is_active", "sort_order"]
    list_filter = ["interval", "is_active"]
    prepopulated_fields = {"slug": ("name",)}


@admin.register(CoinBundle)
class CoinBundleAdmin(admin.ModelAdmin):
    list_display = ["name", "coins", "price_cents", "is_active", "sort_order"]
    list_filter = ["is_active"]


@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = ["user", "plan", "status", "current_period_end", "cancel_at_period_end"]
    list_filter = ["status"]
    search_fields = ["user__username", "user__email", "stripe_subscription_id"]


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ["user", "type", "amount_cents", "coins_delta", "status", "created_at"]
    list_filter = ["type", "status"]
    search_fields = ["user__username", "stripe_payment_intent_id"]
    readonly_fields = ["stripe_payment_intent_id", "metadata", "created_at"]


@admin.register(ChapterUnlock)
class ChapterUnlockAdmin(admin.ModelAdmin):
    list_display = ["user", "chapter", "coins_spent", "created_at"]
    search_fields = ["user__username"]
