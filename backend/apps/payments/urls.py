from django.urls import path

from . import views

# Mounted at /api/v1/payments/
urlpatterns = [
    path("plans/", views.PlanListView.as_view(), name="payment-plans"),
    path("coins/bundles/", views.CoinBundleListView.as_view(), name="coin-bundles"),

    path("subscribe/", views.SubscribeView.as_view(), name="payment-subscribe"),
    path("subscribe/cancel/", views.CancelSubscriptionView.as_view(), name="payment-cancel"),
    path("subscription/", views.CurrentSubscriptionView.as_view(), name="payment-subscription"),

    path("coins/purchase/", views.CoinPurchaseView.as_view(), name="payment-coins-purchase"),
    path("transactions/", views.TransactionListView.as_view(), name="payment-transactions"),

    path("webhooks/stripe/", views.stripe_webhook, name="stripe-webhook"),
]
