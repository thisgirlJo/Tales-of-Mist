"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Minus, Plus, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { chaptersService } from "@/services/chapters.service";
import { paymentsService } from "@/services/payments.service";
import { Button } from "@/components/ui/Button";
import { CommentSection } from "@/components/comment/CommentSection";
import { useAuthStore } from "@/store/auth.store";

const FONT_SIZE_KEY = "tom_reader_font_size";

export default function ChapterReaderPage() {
  const { slug, chapterNumber } = useParams<{ slug: string; chapterNumber: string }>();
  const num = Number(chapterNumber);
  const qc = useQueryClient();
  const { user, refreshProfile } = useAuthStore();

  const [fontSize, setFontSize] = useState(18);

  useEffect(() => {
    const stored = Number(localStorage.getItem(FONT_SIZE_KEY));
    if (stored >= 14 && stored <= 28) setFontSize(stored);
  }, []);

  const adjust = (delta: number) => {
    setFontSize((curr) => {
      const next = Math.min(28, Math.max(14, curr + delta));
      localStorage.setItem(FONT_SIZE_KEY, String(next));
      return next;
    });
  };

  const { data: chapter, isLoading, error, refetch } = useQuery({
    queryKey: ["chapter", slug, num],
    queryFn: () => chaptersService.getOne(slug, num),
    enabled: !!slug && !Number.isNaN(num),
    retry: false,
  });

  const unlockMutation = useMutation({
    mutationFn: () => paymentsService.unlockChapter(slug, num),
    onSuccess: async (res) => {
      toast.success(`Unlocked! ${res.coins_remaining} coins remaining.`);
      await refreshProfile();
      await refetch();
      qc.invalidateQueries({ queryKey: ["chapter", slug, num] });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(detail || "Could not unlock chapter");
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3 max-w-2xl mx-auto">
        <div className="h-8 w-2/3 bg-zinc-900 rounded animate-pulse" />
        <div className="h-64 bg-zinc-900 rounded animate-pulse" />
      </div>
    );
  }

  // Backend returns 402 for locked premium chapters
  const status = (error as { response?: { status?: number } })?.response?.status;
  if (status === 402) {
    return <PremiumGate slug={slug} num={num} user={user} onUnlock={() => unlockMutation.mutate()} isLoading={unlockMutation.isPending} />;
  }

  if (error || !chapter) {
    return (
      <div className="text-center py-12">
        <p className="text-zinc-400">Chapter unavailable.</p>
        <Link href={`/novels/${slug}`} className="text-indigo-400 hover:underline text-sm mt-2 inline-block">
          ← Back to novel
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between text-sm">
        <Link href={`/novels/${slug}`} className="text-zinc-400 hover:text-zinc-200 inline-flex items-center gap-1">
          <ArrowLeft className="size-4" /> Back
        </Link>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => adjust(-2)} aria-label="Decrease font size">
            <Minus className="size-3.5" />
          </Button>
          <span className="text-xs text-zinc-500 w-8 text-center">{fontSize}px</span>
          <Button variant="ghost" size="sm" onClick={() => adjust(2)} aria-label="Increase font size">
            <Plus className="size-3.5" />
          </Button>
        </div>
      </div>

      <header className="space-y-1">
        <p className="text-sm text-zinc-500">Chapter {chapter.chapter_number}</p>
        <h1 className="text-2xl font-bold">{chapter.title}</h1>
        <p className="text-xs text-zinc-500">{chapter.word_count.toLocaleString()} words</p>
      </header>

      <div
        className="prose prose-invert prose-p:my-4 max-w-none whitespace-pre-wrap leading-relaxed text-zinc-200"
        style={{ fontSize: `${fontSize}px` }}
      >
        {chapter.content}
      </div>

      <nav className="flex items-center justify-between pt-8 border-t border-zinc-800">
        <Link
          href={`/novels/${slug}/chapters/${num - 1}`}
          className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-200"
          aria-disabled={num <= 1}
          tabIndex={num <= 1 ? -1 : 0}
          style={num <= 1 ? { pointerEvents: "none", opacity: 0.4 } : undefined}
        >
          <ArrowLeft className="size-4" /> Previous
        </Link>
        <Link
          href={`/novels/${slug}/chapters/${num + 1}`}
          className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-200"
        >
          Next <ArrowRight className="size-4" />
        </Link>
      </nav>

      <CommentSection chapterId={chapter.id} />
    </article>
  );
}

interface PremiumGateProps {
  slug: string;
  num: number;
  user: ReturnType<typeof useAuthStore.getState>["user"];
  onUnlock: () => void;
  isLoading: boolean;
}

function PremiumGate({ slug, num, user, onUnlock, isLoading }: PremiumGateProps) {
  return (
    <div className="max-w-md mx-auto text-center space-y-4 py-12">
      <div className="size-16 rounded-full bg-amber-900/40 grid place-items-center mx-auto">
        <Lock className="size-7 text-amber-400" />
      </div>
      <h1 className="text-2xl font-bold">Premium chapter</h1>
      <p className="text-zinc-400">Chapter {num} is locked. Spend coins to unlock it.</p>

      {!user ? (
        <Link href="/login"><Button>Log in to unlock</Button></Link>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-zinc-500">You have <span className="text-zinc-200 font-semibold">{user.coins}</span> coins.</p>
          <div className="flex gap-2 justify-center">
            <Button onClick={onUnlock} isLoading={isLoading}>Unlock chapter</Button>
            <Link href="/pricing"><Button variant="secondary">Buy more coins</Button></Link>
          </div>
        </div>
      )}

      <Link href={`/novels/${slug}`} className="text-sm text-zinc-500 hover:text-zinc-300 inline-block">
        ← Back to novel
      </Link>
    </div>
  );
}
