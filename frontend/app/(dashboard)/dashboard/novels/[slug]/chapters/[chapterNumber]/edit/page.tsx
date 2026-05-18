"use client";

import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { chaptersService } from "@/services/chapters.service";
import { ChapterEditor, type ChapterDraft } from "@/components/chapter/ChapterEditor";

export default function EditChapterPage() {
  const router = useRouter();
  const { slug, chapterNumber } = useParams<{ slug: string; chapterNumber: string }>();
  const num = Number(chapterNumber);

  const { data: chapter, isLoading } = useQuery({
    queryKey: ["chapter", slug, num],
    queryFn: () => chaptersService.getOne(slug, num),
    enabled: !!slug && !Number.isNaN(num),
  });

  const mutation = useMutation({
    mutationFn: (data: ChapterDraft) => chaptersService.update(slug, num, data),
    onSuccess: () => {
      toast.success("Chapter updated");
      router.push(`/dashboard/novels/${slug}/chapters`);
    },
    onError: () => toast.error("Could not update chapter"),
  });

  if (isLoading || !chapter) {
    return <p className="text-zinc-500 text-sm">Loading…</p>;
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Edit Chapter {chapter.chapter_number}</h1>
      <ChapterEditor
        initial={{
          chapter_number: chapter.chapter_number,
          title: chapter.title,
          content: chapter.content,
          status: chapter.status,
          is_premium: chapter.is_premium,
          coin_cost: chapter.coin_cost,
        }}
        isLoading={mutation.isPending}
        onSubmit={(data) => mutation.mutate(data)}
        onCancel={() => router.back()}
        submitLabel="Save changes"
      />
    </div>
  );
}
