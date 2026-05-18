"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { toast } from "sonner";

import { reviewsService } from "@/services/reviews.service";
import { useAuthStore } from "@/store/auth.store";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { StarRating } from "@/components/common/StarRating";
import { cn } from "@/utils/cn";
import { timeAgo } from "@/utils/format";
import type { Review } from "@/types/review";

export function ReviewSection({ slug }: { slug: string }) {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["reviews", slug],
    queryFn: () => reviewsService.list(slug),
  });

  const userReview = data?.results.find((r) => r.user.id === user?.id);

  return (
    <section className="space-y-5 mt-12 pt-8 border-t border-zinc-800">
      <h2 className="text-xl font-semibold">
        Reviews {data?.count ? `(${data.count})` : ""}
      </h2>

      {!user && (
        <div className="rounded-md border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-400">
          <Link href="/login" className="text-indigo-400 hover:underline">Log in</Link> to leave a review.
        </div>
      )}

      {user && !userReview && <ReviewForm slug={slug} />}

      {isLoading && <p className="text-zinc-500 text-sm">Loading reviews…</p>}

      <div className="space-y-5">
        {data?.results.map((r) => (
          <ReviewItem key={r.id} review={r} slug={slug} />
        ))}
        {data && data.results.length === 0 && (
          <p className="text-sm text-zinc-500">No reviews yet — be the first.</p>
        )}
      </div>
    </section>
  );

  function ReviewItem({ review, slug }: { review: Review; slug: string }) {
    const likeMutation = useMutation({
      mutationFn: () => reviewsService.like(slug, review.id),
      onSuccess: () => qc.invalidateQueries({ queryKey: ["reviews", slug] }),
    });
    return (
      <div className="flex gap-3">
        <div className="size-9 rounded-full bg-gradient-to-br from-indigo-700 to-zinc-800 grid place-items-center text-sm font-semibold shrink-0">
          {review.user.username[0]?.toUpperCase()}
        </div>
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-3">
            <span className="font-medium text-sm">{review.user.username}</span>
            <StarRating value={review.rating} readOnly size="sm" />
            <span className="text-xs text-zinc-500">{timeAgo(review.created_at)}</span>
          </div>
          <p className="text-sm text-zinc-200 whitespace-pre-wrap">{review.content}</p>
          <button
            type="button"
            onClick={() => user && likeMutation.mutate()}
            disabled={!user || likeMutation.isPending}
            className={cn(
              "inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 transition disabled:opacity-50",
              review.is_liked && "text-rose-400"
            )}
          >
            <Heart className={cn("size-3.5", review.is_liked && "fill-current")} />
            {review.like_count}
          </button>
        </div>
      </div>
    );
  }
}

function ReviewForm({ slug }: { slug: string }) {
  const qc = useQueryClient();
  const [rating, setRating] = useState(0);
  const [content, setContent] = useState("");

  const mutation = useMutation({
    mutationFn: () => reviewsService.create(slug, rating, content),
    onSuccess: () => {
      toast.success("Review posted");
      setRating(0);
      setContent("");
      qc.invalidateQueries({ queryKey: ["reviews", slug] });
      qc.invalidateQueries({ queryKey: ["novel", slug] });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(detail || "Failed to post review");
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (rating > 0 && content.trim()) mutation.mutate();
      }}
      className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 space-y-3"
    >
      <div className="flex items-center gap-3">
        <span className="text-sm text-zinc-400">Your rating:</span>
        <StarRating value={rating} onChange={setRating} />
      </div>
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="What did you think of this novel?"
      />
      <div className="flex justify-end">
        <Button
          type="submit"
          size="sm"
          isLoading={mutation.isPending}
          disabled={rating === 0 || !content.trim()}
        >
          Post review
        </Button>
      </div>
    </form>
  );
}
