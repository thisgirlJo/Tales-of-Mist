import { api } from "./api";
import type {
  CoinBundle,
  Plan,
  Subscription,
  Transaction,
} from "@/types/payment";
import type { PaginatedResponse } from "@/types/novel";

export const paymentsService = {
  async listPlans(): Promise<Plan[]> {
    const res = await api.get<Plan[]>("/payments/plans/");
    return res.data;
  },

  async listCoinBundles(): Promise<CoinBundle[]> {
    const res = await api.get<CoinBundle[]>("/payments/coins/bundles/");
    return res.data;
  },

  async subscribe(planSlug: string): Promise<{ checkout_url: string }> {
    const res = await api.post("/payments/subscribe/", { plan: planSlug });
    return res.data;
  },

  async cancelSubscription(): Promise<Subscription> {
    const res = await api.post<Subscription>("/payments/subscribe/cancel/");
    return res.data;
  },

  async currentSubscription(): Promise<{ subscription: Subscription | null }> {
    const res = await api.get("/payments/subscription/");
    return res.data;
  },

  async buyCoins(bundleId: string): Promise<{ checkout_url: string }> {
    const res = await api.post("/payments/coins/purchase/", { bundle_id: bundleId });
    return res.data;
  },

  async transactions(): Promise<PaginatedResponse<Transaction>> {
    const res = await api.get<PaginatedResponse<Transaction>>("/payments/transactions/");
    return res.data;
  },

  async unlockChapter(slug: string, chapterNumber: number) {
    const res = await api.post(`/novels/${slug}/chapters/${chapterNumber}/unlock/`);
    return res.data as {
      success: boolean;
      unlocked: boolean;
      coins_remaining: number;
      unlock_id: string;
    };
  },
};
