"use client";

import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bookmark, X } from "lucide-react";
import { toast } from "sonner";

import { readingService } from "@/services/chapters.service";
import { useAuthStore } from "@/store/auth.store";
import { Button } from "@/components/ui/Button";
import { timeAgo } from "@/utils/format";

interface BookmarkRow {
  id: string;
  novel: string;
  novel_slug: string;
  novel_title: string;
  chapter: string | null;
  note: string;
  created_at: string;
}

export default function BookmarksPage() {
  const user = useAuthStore((s) => s.user);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["bookmarks"],
    queryFn: async () => (await readingService.listBookmarks()) as { results: BookmarkRow[] },
    enabled: !!user,
  });

  const removeMutation = useMutation({
    mutationFn: (slug: string) => readingService.removeBookmark(slug),
    onSuccess: () => {
      toast.success("Removed");
      qc.invalidateQueries({ queryKey: ["bookmarks"] });
    },
  });

  if (!isHydrated) return null;
  if (!user) {
    return (
      <div className="text-center py-16">
        <p className="text-zinc-400">
          <Link href="/login" className="text-indigo-400 hover:underline">Log in</Link> to view your bookmarks.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Bookmark className="size-6 text-indigo-400" /> My Bookmarks
      </h1>

      {isLoading && <p className="text-zinc-500 text-sm">Loading…</p>}

      {data?.results && data.results.length === 0 && (
        <p className="text-zinc-500 text-sm">
          No bookmarks yet. <Link href="/" className="text-indigo-400 hover:underline">Browse novels</Link> to start.
        </p>
      )}

      <div className="space-y-2">
        {data?.results.map((b) => (
          <div
            key={b.id}
            className="flex items-center justify-between gap-3 p-4 rounded-md border border-zinc-800 bg-zinc-900 hover:border-indigo-500/40 transition"
          >
            <Link href={`/novels/${b.novel_slug}`} className="flex-1 min-w-0">
              <p className="font-medium truncate">{b.novel_title}</p>
              <p className="text-xs text-zinc-500">Saved {timeAgo(b.created_at)}</p>
              {b.note && <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{b.note}</p>}
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => removeMutation.mutate(b.novel_slug)}
              aria-label="Remove bookmark"
            >
              <X className="size-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
