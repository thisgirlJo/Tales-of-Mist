"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Plus, Edit, FileText } from "lucide-react";

import { novelsService } from "@/services/novels.service";
import { useAuthStore } from "@/store/auth.store";
import { Button } from "@/components/ui/Button";
import { compactNumber } from "@/utils/format";

export default function MyNovelsPage() {
  const user = useAuthStore((s) => s.user);

  const { data, isLoading } = useQuery({
    queryKey: ["my-novels", user?.username],
    queryFn: () => novelsService.list({ author: user!.username, page_size: 50 }),
    enabled: !!user,
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Novels</h1>
        <Link href="/dashboard/novels/new">
          <Button size="sm"><Plus className="size-4" /> New Novel</Button>
        </Link>
      </div>

      {isLoading && <p className="text-sm text-zinc-500">Loading…</p>}

      {data && data.results.length === 0 && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-12 text-center space-y-3">
          <p className="text-zinc-400">You haven&apos;t published any novels yet.</p>
          <Link href="/dashboard/novels/new"><Button>Start writing</Button></Link>
        </div>
      )}

      <div className="space-y-2">
        {data?.results.map((n) => (
          <div
            key={n.id}
            className="flex items-center justify-between gap-4 p-4 rounded-md border border-zinc-800 bg-zinc-900"
          >
            <div className="flex-1 min-w-0">
              <Link href={`/novels/${n.slug}`} className="font-semibold hover:text-indigo-300 truncate block">
                {n.title}
              </Link>
              <div className="flex items-center gap-3 text-xs text-zinc-500 mt-1">
                <span className="capitalize">{n.status}</span>
                <span>·</span>
                <span>{n.chapter_count} chapters</span>
                <span>·</span>
                <span>{compactNumber(n.view_count)} views</span>
                <span>·</span>
                <span>★ {n.avg_rating}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link href={`/dashboard/novels/${n.slug}/chapters`}>
                <Button variant="secondary" size="sm"><FileText className="size-4" /> Chapters</Button>
              </Link>
              <Link href={`/dashboard/novels/${n.slug}/edit`}>
                <Button variant="ghost" size="sm"><Edit className="size-4" /></Button>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
