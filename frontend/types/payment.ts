export type PlanInterval = "month" | "year";

export interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string;
  interval: PlanInterval;
  price_cents: number;
  price_dollars: number;
  currency: string;
  coin_grant: number;
  is_active: boolean;
}

export interface CoinBundle {
  id: string;
  name: string;
  coins: number;
  price_cents: number;
  currency: string;
  is_active: boolean;
}

export type SubscriptionStatus = "trialing" | "active" | "past_due" | "cancelled" | "expired";

export interface Subscription {
  id: string;
  plan: Plan;
  status: SubscriptionStatus;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
}

export type TransactionType = "subscription" | "coin_purchase" | "chapter_unlock" | "refund";
export type TransactionStatus = "pending" | "completed" | "failed" | "refunded";

export interface Transaction {
  id: string;
  type: TransactionType;
  amount_cents: number;
  currency: string;
  coins_delta: number;
  status: TransactionStatus;
  metadata: Record<string, unknown>;
  created_at: string;
}
