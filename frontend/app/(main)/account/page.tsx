"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Coins, Crown } from "lucide-react";
import { toast } from "sonner";

import { paymentsService } from "@/services/payments.service";
import { useAuthStore } from "@/store/auth.store";
import { Button } from "@/components/ui/Button";
import { timeAgo } from "@/utils/format";
import type { Transaction } from "@/types/payment";

const TYPE_LABEL: Record<string, string> = {
  subscription: "Subscription",
  coin_purchase: "Coin purchase",
  chapter_unlock: "Chapter unlock",
  refund: "Refund",
};

export default function AccountPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { user, isHydrated, refreshProfile } = useAuthStore();

  useEffect(() => {
    if (isHydrated && !user) router.replace("/login");
  }, [isHydrated, user, router]);

  // Refresh profile on mount in case coins changed (e.g. after Stripe redirect)
  useEffect(() => {
    if (user) refreshProfile().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { data: subData } = useQuery({
    queryKey: ["subscription"],
    queryFn: () => paymentsService.currentSubscription(),
    enabled: !!user,
  });

  const { data: txns } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => paymentsService.transactions(),
    enabled: !!user,
  });

  const cancelMutation = useMutation({
    mutationFn: () => paymentsService.cancelSubscription(),
    onSuccess: () => {
      toast.success("Subscription will end at the period close.");
      qc.invalidateQueries({ queryKey: ["subscription"] });
    },
    onError: () => toast.error("Could not cancel"),
  });

  if (!user) return null;

  const sub = subData?.subscription;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">My Account</h1>

      <section className="grid md:grid-cols-2 gap-4">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5 space-y-2">
          <h2 className="text-sm text-zinc-400 inline-flex items-center gap-2">
            <Coins className="size-4 text-amber-400" /> Coin balance
          </h2>
          <p className="text-3xl font-bold">{user.coins.toLocaleString()}</p>
          <Link href="/pricing" className="text-sm text-indigo-400 hover:underline">
            Buy more →
          </Link>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5 space-y-2">
          <h2 className="text-sm text-zinc-400 inline-flex items-center gap-2">
            <Crown className="size-4 text-amber-400" /> Subscription
          </h2>
          {sub ? (
            <>
              <p className="text-lg font-semibold">{sub.plan.name}</p>
              <p className="text-xs text-zinc-500 capitalize">{sub.status}</p>
              {sub.current_period_end && (
                <p className="text-xs text-zinc-500">
                  Renews {new Date(sub.current_period_end).toLocaleDateString()}
                </p>
              )}
              {!sub.cancel_at_period_end && sub.status === "active" && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => cancelMutation.mutate()}
                  isLoading={cancelMutation.isPending}
                >
                  Cancel
                </Button>
              )}
              {sub.cancel_at_period_end && (
                <p className="text-xs text-amber-400">Will end at period close</p>
              )}
            </>
          ) : (
            <>
              <p className="text-zinc-400 text-sm">No active subscription</p>
              <Link href="/pricing">
                <Button size="sm">View plans</Button>
              </Link>
            </>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Transaction history</h2>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 divide-y divide-zinc-800">
          {!txns || txns.results.length === 0 ? (
            <p className="p-6 text-zinc-500 text-sm text-center">No transactions yet.</p>
          ) : (
            txns.results.map((t: Transaction) => (
              <div key={t.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-medium">{TYPE_LABEL[t.type] ?? t.type}</p>
                  <p className="text-xs text-zinc-500">{timeAgo(t.created_at)} · {t.status}</p>
                </div>
                <div className="text-right">
                  {t.amount_cents > 0 && (
                    <p className="text-sm">${(t.amount_cents / 100).toFixed(2)} {t.currency}</p>
                  )}
                  {t.coins_delta !== 0 && (
                    <p className={`text-xs ${t.coins_delta > 0 ? "text-emerald-400" : "text-rose-400"}`}>
                      {t.coins_delta > 0 ? "+" : ""}{t.coins_delta} coins
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
