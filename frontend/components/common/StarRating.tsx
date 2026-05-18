"use client";

import { Star } from "lucide-react";

import { cn } from "@/utils/cn";

interface Props {
  value: number;
  onChange?: (value: number) => void;
  size?: "sm" | "md" | "lg";
  readOnly?: boolean;
}

const sizeClass: Record<NonNullable<Props["size"]>, string> = {
  sm: "size-3.5",
  md: "size-5",
  lg: "size-6",
};

export function StarRating({ value, onChange, size = "md", readOnly = false }: Props) {
  const interactive = !readOnly && !!onChange;
  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={!interactive}
          onClick={() => onChange?.(star)}
          aria-label={`${star} star${star > 1 ? "s" : ""}`}
          className={cn(
            "transition",
            interactive && "hover:scale-110 cursor-pointer",
            !interactive && "cursor-default"
          )}
        >
          <Star
            className={cn(
              sizeClass[size],
              star <= value ? "fill-amber-400 text-amber-400" : "text-zinc-700"
            )}
          />
        </button>
      ))}
    </div>
  );
}
