"use client";

import { useQuery } from "@tanstack/react-query";

import { novelsService } from "@/services/novels.service";
import { NovelCard } from "@/components/novel/NovelCard";

export default function HomePage() {
  const { data: trending, isLoading: trendingLoading } = useQuery({
    queryKey: ["novels", "trending"],
    queryFn: () => novelsService.trending(),
  });

  const { data: latest, isLoading: latestLoading } = useQuery({
    queryKey: ["novels", "latest"],
    queryFn: () => novelsService.list({ ordering: "-created_at", page_size: 12 }),
  });

  return (
    <div className="space-y-12">
      <section>
        <div className="text-center py-12 px-4 rounded-2xl bg-gradient-to-br from-indigo-950 via-zinc-900 to-zinc-950 border border-zinc-800">
          <h1 className="text-4xl md:text-5xl font-bold mb-3 bg-gradient-to-br from-white to-zinc-400 bg-clip-text text-transparent">
            Tales of Mist
          </h1>
          <p className="text-zinc-400 max-w-xl mx-auto">
            Discover serialized fantasy, sci-fi, and wuxia. Read, bookmark, review — or publish your own.
          </p>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">🔥 Trending</h2>
        {trendingLoading ? (
          <SkeletonGrid />
        ) : (
          <Grid novels={trending ?? []} />
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">📚 Latest</h2>
        {latestLoading ? (
          <SkeletonGrid />
        ) : (
          <Grid novels={latest?.results ?? []} />
        )}
      </section>
    </div>
  );
}

function Grid({ novels }: { novels: import("@/types/novel").Novel[] }) {
  if (novels.length === 0) {
    return <p className="text-zinc-500 text-sm">No novels yet — be the first to publish.</p>;
  }
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {novels.map((n) => (
        <NovelCard key={n.id} novel={n} />
      ))}
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="aspect-[3/4] rounded-lg bg-zinc-900 border border-zinc-800 animate-pulse" />
      ))}
    </div>
  );
}
