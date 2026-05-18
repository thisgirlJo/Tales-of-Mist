"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { novelsService } from "@/services/novels.service";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import type { NovelStatus } from "@/types/novel";

export default function NewNovelPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<NovelStatus>("ongoing");
  const [coverUrl, setCoverUrl] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      novelsService.create({
        title,
        description,
        status,
        cover_url: coverUrl,
      }),
    onSuccess: (novel) => {
      toast.success("Novel created!");
      router.push(`/dashboard/novels/${novel.slug}/chapters`);
    },
    onError: () => toast.error("Could not create novel"),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <div className="max-w-xl space-y-5">
      <h1 className="text-2xl font-bold">New Novel</h1>

      <form onSubmit={onSubmit} className="space-y-4">
        <Input label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Synopsis your readers will see…"
        />
        <Input
          label="Cover image URL (optional)"
          type="url"
          value={coverUrl}
          onChange={(e) => setCoverUrl(e.target.value)}
        />
        <div>
          <label htmlFor="status" className="block text-sm font-medium text-zinc-300 mb-1.5">
            Status
          </label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as NovelStatus)}
            className="w-full h-10 px-3 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-100"
          >
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
            <option value="hiatus">Hiatus</option>
            <option value="dropped">Dropped</option>
          </select>
        </div>

        <div className="flex gap-2 pt-2">
          <Button type="submit" isLoading={mutation.isPending}>Create novel</Button>
          <Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
