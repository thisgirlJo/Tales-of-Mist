"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { commentsService } from "@/services/comments.service";

interface Props {
  chapterId: string;
  parent?: string;
  onSuccess?: () => void;
  placeholder?: string;
}

export function CommentForm({ chapterId, parent, onSuccess, placeholder }: Props) {
  const [content, setContent] = useState("");
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => commentsService.create(chapterId, content, parent),
    onSuccess: () => {
      setContent("");
      toast.success(parent ? "Reply posted" : "Comment posted");
      qc.invalidateQueries({ queryKey: ["comments", chapterId] });
      if (parent) {
        qc.invalidateQueries({ queryKey: ["comment-replies", parent] });
      }
      onSuccess?.();
    },
    onError: () => toast.error("Failed to post — please try again"),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (content.trim()) mutation.mutate();
      }}
      className="space-y-2"
    >
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={placeholder ?? "Share your thoughts…"}
        required
      />
      <div className="flex justify-end">
        <Button type="submit" size="sm" isLoading={mutation.isPending} disabled={!content.trim()}>
          {parent ? "Reply" : "Post comment"}
        </Button>
      </div>
    </form>
  );
}
