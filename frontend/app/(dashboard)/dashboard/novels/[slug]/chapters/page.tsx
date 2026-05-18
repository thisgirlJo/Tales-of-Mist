"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, Edit, Eye } from "lucide-react";

import { chaptersService } from "@/services/chapters.service";
import { Button } from "@/components/ui/Button";
import { cn } from "@/utils/cn";

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-zinc-800 text-zinc-300",
  scheduled: "bg-amber-900/40 text-amber-300",
  published: "bg-emerald-900/40 text-emerald-300",
};

export default function ManageChaptersPage() {
  const { slug } = useParams<{ slug: string }>();

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard-chapters", slug],
    queryFn: () => chaptersService.listForNovel(slug),
    enabled: !!slug,
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Manage Chapters</h1>
        <Link href={`/dashboard/novels/${slug}/chapters/new`}>
          <Button size="sm"><Plus className="size-4" /> New Chapter</Button>
        </Link>
      </div>

      {isLoading && <p className="text-sm text-zinc-500">Loading…</p>}

      {data && data.results.length === 0 && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-12 text-center space-y-3">
          <p className="text-zinc-400">No chapters yet.</p>
          <Link href={`/dashboard/novels/${slug}/chapters/new`}>
            <Button>Write your first chapter</Button>
          </Link>
        </div>
      )}

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 divide-y divide-zinc-800">
        {data?.results.map((ch) => (
          <div key={ch.id} className="flex items-center gap-4 p-4">
            <span className="text-zinc-500 text-sm w-12 shrink-0">Ch.{ch.chapter_number}</span>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{ch.title}</p>
              <p className="text-xs text-zinc-500 mt-0.5">
                {ch.word_count.toLocaleString()} words
              </p>
            </div>
            <span className={cn("px-2 py-0.5 rounded-full text-xs capitalize shrink-0", STATUS_STYLES[ch.status])}>
              {ch.status}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {ch.status === "published" && (
                <Link href={`/novels/${slug}/chapters/${ch.chapter_number}`}>
                  <Button variant="ghost" size="sm" aria-label="Preview"><Eye className="size-4" /></Button>
                </Link>
              )}
              <Link href={`/dashboard/novels/${slug}/chapters/${ch.chapter_number}/edit`}>
                <Button variant="ghost" size="sm" aria-label="Edit"><Edit className="size-4" /></Button>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
