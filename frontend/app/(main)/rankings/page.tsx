"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { novelsService } from "@/services/novels.service";
import { NovelCard } from "@/components/novel/NovelCard";
import { cn } from "@/utils/cn";

const TABS = [
  { key: "trending", label: "🔥 Trending" },
  { key: "rating", label: "⭐ Top Rated" },
  { key: "views", label: "👁 Most Viewed" },
  { key: "newest", label: "✨ Newest" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const ORDERING: Record<TabKey, string> = {
  trending: "-bookmark_count",
  rating: "-avg_rating",
  views: "-view_count",
  newest: "-created_at",
};

export default function RankingsPage() {
  const [tab, setTab] = useState<TabKey>("trending");

  const { data, isLoading } = useQuery({
    queryKey: ["rankings", tab],
    queryFn: () =>
      tab === "trending"
        ? novelsService.trending()
        : novelsService.list({ ordering: ORDERING[tab], page_size: 30 }).then((r) => r.results),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Rankings</h1>

      <div className="flex flex-wrap gap-2 border-b border-zinc-800 -mx-4 px-4 pb-px">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "px-4 py-2 text-sm rounded-t-md border-b-2 transition",
              tab === t.key
                ? "border-indigo-500 text-zinc-100"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-zinc-500 text-sm">Loading…</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {(data ?? []).map((n) => <NovelCard key={n.id} novel={n} />)}
          {data && data.length === 0 && (
            <p className="text-zinc-500 text-sm col-span-full">No novels here yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
