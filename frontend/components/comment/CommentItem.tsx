"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, MessageSquare, Pin } from "lucide-react";

import { commentsService } from "@/services/comments.service";
import { useAuthStore } from "@/store/auth.store";
import { cn } from "@/utils/cn";
import { timeAgo } from "@/utils/format";
import type { Comment } from "@/types/comment";
import { CommentForm } from "./CommentForm";

interface Props {
  comment: Comment;
  chapterId: string;
  depth?: number;
}

export function CommentItem({ comment, chapterId, depth = 0 }: Props) {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const [showReplies, setShowReplies] = useState(false);
  const [showReplyForm, setShowReplyForm] = useState(false);

  const likeMutation = useMutation({
    mutationFn: () => commentsService.like(chapterId, comment.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comments", chapterId] }),
  });

  const { data: replies, isLoading: repliesLoading } = useQuery({
    queryKey: ["comment-replies", comment.id],
    queryFn: () => commentsService.listReplies(chapterId, comment.id),
    enabled: showReplies,
  });

  return (
    <div className={cn("space-y-2", depth > 0 && "ml-6 pl-3 border-l border-zinc-800")}>
      <div className="flex gap-3">
        <div className="size-8 rounded-full bg-gradient-to-br from-indigo-700 to-zinc-800 grid place-items-center text-xs font-semibold shrink-0">
          {comment.user.username[0]?.toUpperCase()}
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium">{comment.user.username}</span>
            {comment.is_pinned && <Pin className="size-3 text-amber-400" />}
            <span className="text-xs text-zinc-500">• {timeAgo(comment.created_at)}</span>
            {comment.edited && <span className="text-xs text-zinc-600">(edited)</span>}
          </div>
          <p className="text-sm text-zinc-200 whitespace-pre-wrap break-words">{comment.content}</p>

          <div className="flex items-center gap-3 text-xs text-zinc-500 pt-1">
            <button
              type="button"
              onClick={() => user && likeMutation.mutate()}
              disabled={!user || likeMutation.isPending}
              className={cn(
                "inline-flex items-center gap-1 hover:text-zinc-300 transition disabled:opacity-50",
                comment.is_liked && "text-rose-400"
              )}
            >
              <Heart className={cn("size-3.5", comment.is_liked && "fill-current")} />
              {comment.like_count}
            </button>

            {user && depth < 3 && (
              <button
                type="button"
                onClick={() => setShowReplyForm((v) => !v)}
                className="inline-flex items-center gap-1 hover:text-zinc-300"
              >
                <MessageSquare className="size-3.5" />
                Reply
              </button>
            )}

            {comment.reply_count > 0 && (
              <button
                type="button"
                onClick={() => setShowReplies((v) => !v)}
                className="text-indigo-400 hover:underline"
              >
                {showReplies ? "Hide" : "Show"} {comment.reply_count}{" "}
                {comment.reply_count === 1 ? "reply" : "replies"}
              </button>
            )}
          </div>

          {showReplyForm && (
            <div className="pt-2">
              <CommentForm
                chapterId={chapterId}
                parent={comment.id}
                placeholder={`Reply to ${comment.user.username}…`}
                onSuccess={() => {
                  setShowReplyForm(false);
                  setShowReplies(true);
                }}
              />
            </div>
          )}
        </div>
      </div>

      {showReplies && (
        <div className="space-y-3">
          {repliesLoading && <p className="text-xs text-zinc-500 ml-11">Loading replies…</p>}
          {replies?.map((r) => (
            <CommentItem key={r.id} comment={r} chapterId={chapterId} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
