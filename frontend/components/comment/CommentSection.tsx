"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import { commentsService } from "@/services/comments.service";
import { useAuthStore } from "@/store/auth.store";
import { CommentForm } from "./CommentForm";
import { CommentItem } from "./CommentItem";

export function CommentSection({ chapterId }: { chapterId: string }) {
  const user = useAuthStore((s) => s.user);

  const { data, isLoading } = useQuery({
    queryKey: ["comments", chapterId],
    queryFn: () => commentsService.list(chapterId),
  });

  return (
    <section className="space-y-5 mt-12 pt-8 border-t border-zinc-800">
      <h2 className="text-xl font-semibold">
        Comments {data?.count ? `(${data.count})` : ""}
      </h2>

      {user ? (
        <CommentForm chapterId={chapterId} />
      ) : (
        <div className="rounded-md border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-400">
          <Link href="/login" className="text-indigo-400 hover:underline">
            Log in
          </Link>{" "}
          to leave a comment.
        </div>
      )}

      {isLoading && <p className="text-zinc-500 text-sm">Loading comments…</p>}

      <div className="space-y-5">
        {data?.results.map((c) => (
          <CommentItem key={c.id} comment={c} chapterId={chapterId} />
        ))}
        {data && data.results.length === 0 && (
          <p className="text-sm text-zinc-500">Be the first to comment.</p>
        )}
      </div>
    </section>
  );
}
