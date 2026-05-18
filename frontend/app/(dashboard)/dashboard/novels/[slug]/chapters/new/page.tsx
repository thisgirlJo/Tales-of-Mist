"use client";

import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { chaptersService } from "@/services/chapters.service";
import { ChapterEditor, type ChapterDraft } from "@/components/chapter/ChapterEditor";

export default function NewChapterPage() {
  const router = useRouter();
  const { slug } = useParams<{ slug: string }>();

  // Pre-fill chapter_number with the next number after the highest existing
  const { data: existing } = useQuery({
    queryKey: ["dashboard-chapters", slug],
    queryFn: () => chaptersService.listForNovel(slug),
    enabled: !!slug,
  });
  const nextNumber =
    (existing?.results.reduce((max, c) => Math.max(max, c.chapter_number), 0) ?? 0) + 1;

  const mutation = useMutation({
    mutationFn: (data: ChapterDraft) => chaptersService.create(slug, data),
    onSuccess: () => {
      toast.success("Chapter saved");
      router.push(`/dashboard/novels/${slug}/chapters`);
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(detail || "Could not save chapter");
    },
  });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">New Chapter</h1>
      <ChapterEditor
        initial={{ chapter_number: nextNumber }}
        isLoading={mutation.isPending}
        onSubmit={(data) => mutation.mutate(data)}
        onCancel={() => router.back()}
      />
    </div>
  );
}
