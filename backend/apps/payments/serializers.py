from rest_framework import serializers

from .models import CoinBundle, Plan, Subscription, Transaction


class PlanSerializer(serializers.ModelSerializer):
    price_dollars = serializers.FloatField(read_only=True)

    class Meta:
        model = Plan
        fields = [
            "id", "name", "slug", "description", "interval",
            "price_cents", "price_dollars", "currency",
            "coin_grant", "is_active",
        ]


class CoinBundleSerializer(serializers.ModelSerializer):
    class Meta:
        model = CoinBundle
        fields = ["id", "name", "coins", "price_cents", "currency", "is_active"]


class SubscriptionSerializer(serializers.ModelSerializer):
    plan = PlanSerializer(read_only=True)

    class Meta:
        model = Subscription
        fields = [
            "id", "plan", "status", "current_period_start",
            "current_period_end", "cancel_at_period_end", "created_at",
        ]


class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = [
            "id", "type", "amount_cents", "currency", "coins_delta",
            "status", "metadata", "created_at",
        ]
