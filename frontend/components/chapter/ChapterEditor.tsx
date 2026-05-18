"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import type { ChapterStatus } from "@/types/chapter";

export interface ChapterDraft {
  chapter_number: number;
  title: string;
  content: string;
  status: ChapterStatus;
  is_premium: boolean;
  coin_cost: number;
}

interface Props {
  initial?: Partial<ChapterDraft>;
  isLoading?: boolean;
  onSubmit: (data: ChapterDraft) => void;
  onCancel?: () => void;
  submitLabel?: string;
}

export function ChapterEditor({ initial, isLoading, onSubmit, onCancel, submitLabel }: Props) {
  const [chapterNumber, setChapterNumber] = useState(initial?.chapter_number ?? 1);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [status, setStatus] = useState<ChapterStatus>(initial?.status ?? "draft");
  const [isPremium, setIsPremium] = useState(initial?.is_premium ?? false);
  const [coinCost, setCoinCost] = useState(initial?.coin_cost ?? 0);

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({
      chapter_number: chapterNumber,
      title,
      content,
      status,
      is_premium: isPremium,
      coin_cost: isPremium ? coinCost : 0,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-[120px_1fr] gap-3">
        <Input
          label="Chapter #"
          type="number"
          min={1}
          required
          value={chapterNumber}
          onChange={(e) => setChapterNumber(Number(e.target.value))}
        />
        <Input
          label="Title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <Textarea
        label="Content"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={20}
        className="min-h-96 font-serif"
        required
      />
      <p className="text-xs text-zinc-500">{wordCount.toLocaleString()} words</p>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="status" className="block text-sm font-medium text-zinc-300 mb-1.5">
            Status
          </label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ChapterStatus)}
            className="w-full h-10 px-3 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-100"
          >
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
          </select>
        </div>
        <div className="flex items-end gap-3">
          <label className="inline-flex items-center gap-2 text-sm h-10">
            <input
              type="checkbox"
              checked={isPremium}
              onChange={(e) => setIsPremium(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-900"
            />
            Premium
          </label>
          {isPremium && (
            <Input
              type="number"
              min={0}
              value={coinCost}
              onChange={(e) => setCoinCost(Number(e.target.value))}
              placeholder="Coins"
              className="flex-1"
            />
          )}
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="submit" isLoading={isLoading}>
          {submitLabel ?? "Save chapter"}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
