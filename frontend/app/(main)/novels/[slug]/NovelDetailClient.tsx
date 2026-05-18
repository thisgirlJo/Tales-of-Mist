"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Eye, Star, BookOpen } from "lucide-react";
import { toast } from "sonner";

import { chaptersService, readingService } from "@/services/chapters.service";
import { novelsService } from "@/services/novels.service";
import { Button } from "@/components/ui/Button";
import { ReviewSection } from "@/components/novel/ReviewSection";
import { useAuthStore } from "@/store/auth.store";

export function NovelDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();

  const { data: novel, isLoading } = useQuery({
    queryKey: ["novel", slug],
    queryFn: () => novelsService.detail(slug),
    enabled: !!slug,
  });

  const { data: chaptersResp } = useQuery({
    queryKey: ["novel", slug, "chapters"],
    queryFn: () => chaptersService.listForNovel(slug),
    enabled: !!slug,
  });

  const bookmarkMutation = useMutation({
    mutationFn: () => readingService.addBookmark(novel!.id),
    onSuccess: () => {
      toast.success("Bookmarked!");
      qc.invalidateQueries({ queryKey: ["bookmarks"] });
    },
    onError: () => toast.error("Failed to bookmark"),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-48 rounded-lg bg-zinc-900 animate-pulse" />
        <div className="h-6 w-1/2 rounded bg-zinc-900 animate-pulse" />
      </div>
    );
  }
  if (!novel) return <p>Novel not found.</p>;

  const chapters = chaptersResp?.results ?? [];
  const firstChapter = chapters[0];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-48 aspect-[3/4] rounded-lg bg-gradient-to-br from-indigo-900/40 to-zinc-900 flex items-center justify-center shrink-0">
          {novel.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={novel.cover_url} alt={novel.title} className="size-full object-cover rounded-lg" />
          ) : (
            <BookOpen className="size-12 text-zinc-700" />
          )}
        </div>

        <div className="flex-1 space-y-3">
          <h1 className="text-3xl font-bold">{novel.title}</h1>
          <p className="text-sm text-zinc-400">
            by <span className="text-zinc-200">{novel.author.username}</span>
            {novel.translator && <> • translated by <span className="text-zinc-200">{novel.translator.username}</span></>}
          </p>

          <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-400">
            <span className="flex items-center gap-1"><Star className="size-4" /> {novel.avg_rating} ({novel.rating_count})</span>
            <span className="flex items-center gap-1"><Eye className="size-4" /> {novel.view_count}</span>
            <span className="flex items-center gap-1"><Bookmark className="size-4" /> {novel.bookmark_count}</span>
            <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 capitalize text-xs">{novel.status}</span>
          </div>

          {novel.genres.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {novel.genres.map((g) => (
                <span key={g.id} className="px-2 py-0.5 rounded-full bg-indigo-900/40 text-indigo-300 text-xs">
                  {g.name}
                </span>
              ))}
            </div>
          )}

          <p className="text-zinc-300 leading-relaxed pt-2">{novel.description}</p>

          <div className="flex gap-2 pt-2">
            {firstChapter && (
              <Button
                onClick={() => router.push(`/novels/${slug}/chapters/${firstChapter.chapter_number}`)}
              >
                Start reading
              </Button>
            )}
            {user && (
              <Button
                variant="secondary"
                onClick={() => bookmarkMutation.mutate()}
                isLoading={bookmarkMutation.isPending}
              >
                <Bookmark className="size-4" />
                Bookmark
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Chapter list */}
      <section>
        <h2 className="text-xl font-semibold mb-3">Chapters ({chapters.length})</h2>
        <div className="rounded-lg border border-zinc-800 divide-y divide-zinc-800">
          {chapters.length === 0 ? (
            <p className="p-6 text-zinc-500 text-sm text-center">No chapters published yet.</p>
          ) : (
            chapters.map((ch) => (
              <Link
                key={ch.id}
                href={`/novels/${slug}/chapters/${ch.chapter_number}`}
                className="flex items-center justify-between p-4 hover:bg-zinc-900 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-zinc-500 text-sm shrink-0">Ch.{ch.chapter_number}</span>
                  <span className="font-medium truncate">{ch.title}</span>
                  {ch.is_premium && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-900/40 text-amber-300 text-xs shrink-0">
                      Premium
                    </span>
                  )}
                </div>
                <span className="text-xs text-zinc-500 shrink-0">
                  {ch.word_count.toLocaleString()} words
                </span>
              </Link>
            ))
          )}
        </div>
      </section>

      <ReviewSection slug={slug} />
    </div>
  );
}
