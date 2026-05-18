"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { Check, Coins, Crown } from "lucide-react";
import { toast } from "sonner";

import { paymentsService } from "@/services/payments.service";
import { useAuthStore } from "@/store/auth.store";
import { Button } from "@/components/ui/Button";

function formatPrice(cents: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

export default function PricingPage() {
  const user = useAuthStore((s) => s.user);

  const { data: plans } = useQuery({ queryKey: ["plans"], queryFn: () => paymentsService.listPlans() });
  const { data: bundles } = useQuery({ queryKey: ["coin-bundles"], queryFn: () => paymentsService.listCoinBundles() });

  const subscribeMutation = useMutation({
    mutationFn: (slug: string) => paymentsService.subscribe(slug),
    onSuccess: (res) => {
      if (res.checkout_url) window.location.href = res.checkout_url;
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(detail || "Could not start checkout");
    },
  });

  const buyCoinsMutation = useMutation({
    mutationFn: (id: string) => paymentsService.buyCoins(id),
    onSuccess: (res) => {
      if (res.checkout_url) window.location.href = res.checkout_url;
    },
    onError: () => toast.error("Could not start checkout"),
  });

  const handleSubscribe = (slug: string) => {
    if (!user) {
      window.location.href = "/login";
      return;
    }
    subscribeMutation.mutate(slug);
  };

  const handleBuyCoins = (id: string) => {
    if (!user) {
      window.location.href = "/login";
      return;
    }
    buyCoinsMutation.mutate(id);
  };

  return (
    <div className="space-y-12">
      <header className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Choose your plan</h1>
        <p className="text-zinc-400">Unlock premium chapters, support authors, get monthly coins.</p>
      </header>

      <section>
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Crown className="size-5 text-amber-400" /> Subscriptions
        </h2>
        {!plans || plans.length === 0 ? (
          <p className="text-zinc-500 text-sm">No plans available yet.</p>
        ) : (
          <div className="grid md:grid-cols-3 gap-4">
            {plans.map((p) => (
              <div key={p.id} className="rounded-lg border border-zinc-800 bg-zinc-900 p-6 space-y-4 flex flex-col">
                <div>
                  <h3 className="text-lg font-semibold">{p.name}</h3>
                  <p className="text-sm text-zinc-400 mt-1">{p.description}</p>
                </div>
                <div>
                  <span className="text-3xl font-bold">{formatPrice(p.price_cents, p.currency)}</span>
                  <span className="text-zinc-500 text-sm">/{p.interval}</span>
                </div>
                <ul className="space-y-1.5 text-sm text-zinc-300 flex-1">
                  {p.coin_grant > 0 && (
                    <li className="flex items-start gap-2">
                      <Check className="size-4 text-emerald-400 mt-0.5 shrink-0" />
                      {p.coin_grant.toLocaleString()} coins per {p.interval}
                    </li>
                  )}
                  <li className="flex items-start gap-2">
                    <Check className="size-4 text-emerald-400 mt-0.5 shrink-0" />
                    Cancel anytime
                  </li>
                </ul>
                <Button
                  onClick={() => handleSubscribe(p.slug)}
                  isLoading={subscribeMutation.isPending && subscribeMutation.variables === p.slug}
                  className="w-full"
                >
                  Subscribe
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Coins className="size-5 text-amber-400" /> Buy coins
        </h2>
        {!bundles || bundles.length === 0 ? (
          <p className="text-zinc-500 text-sm">No coin bundles available yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {bundles.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => handleBuyCoins(b.id)}
                disabled={buyCoinsMutation.isPending}
                className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 hover:border-indigo-500/50 transition disabled:opacity-50"
              >
                <p className="font-semibold">{b.name}</p>
                <p className="text-2xl font-bold mt-1">{b.coins.toLocaleString()}</p>
                <p className="text-xs text-zinc-500">coins</p>
                <p className="text-sm text-indigo-400 mt-2">{formatPrice(b.price_cents, b.currency)}</p>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
