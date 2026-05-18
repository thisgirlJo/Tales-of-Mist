import Link from "next/link";
import { Eye, Star, BookOpen } from "lucide-react";

import type { Novel } from "@/types/novel";

export function NovelCard({ novel }: { novel: Novel }) {
  return (
    <Link
      href={`/novels/${novel.slug}`}
      className="group block rounded-lg border border-zinc-800 bg-zinc-900 hover:border-indigo-500/50 transition overflow-hidden"
    >
      <div className="aspect-[3/4] bg-gradient-to-br from-indigo-900/40 to-zinc-900 flex items-center justify-center">
        {novel.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={novel.cover_url} alt={novel.title} className="size-full object-cover" />
        ) : (
          <BookOpen className="size-12 text-zinc-700" />
        )}
      </div>
      <div className="p-3 space-y-1.5">
        <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-indigo-300">
          {novel.title}
        </h3>
        <p className="text-xs text-zinc-500">by {novel.author.username}</p>
        <div className="flex items-center gap-3 text-xs text-zinc-400 pt-1">
          <span className="flex items-center gap-1">
            <Star className="size-3" />
            {novel.avg_rating}
          </span>
          <span className="flex items-center gap-1">
            <Eye className="size-3" />
            {novel.view_count}
          </span>
          <span className="ml-auto text-zinc-500 capitalize">{novel.status}</span>
        </div>
      </div>
    </Link>
  );
}
