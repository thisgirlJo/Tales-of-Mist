import { api } from "./api";
import type { Comment } from "@/types/comment";
import type { PaginatedResponse } from "@/types/novel";

export const commentsService = {
  async list(chapterId: string): Promise<PaginatedResponse<Comment>> {
    const res = await api.get<PaginatedResponse<Comment>>(
      `/chapters/${chapterId}/comments/`
    );
    return res.data;
  },

  async listReplies(chapterId: string, commentId: string): Promise<Comment[]> {
    const res = await api.get<Comment[] | PaginatedResponse<Comment>>(
      `/chapters/${chapterId}/comments/${commentId}/replies/`
    );
    if (Array.isArray(res.data)) return res.data;
    return res.data.results ?? [];
  },

  async create(chapterId: string, content: string, parent?: string): Promise<Comment> {
    const res = await api.post<Comment>(`/chapters/${chapterId}/comments/`, {
      content,
      parent,
    });
    return res.data;
  },

  async update(chapterId: string, commentId: string, content: string): Promise<Comment> {
    const res = await api.patch<Comment>(
      `/chapters/${chapterId}/comments/${commentId}/`,
      { content }
    );
    return res.data;
  },

  async remove(chapterId: string, commentId: string): Promise<void> {
    await api.delete(`/chapters/${chapterId}/comments/${commentId}/`);
  },

  async like(chapterId: string, commentId: string): Promise<{ liked: boolean; like_count: number }> {
    const res = await api.post(`/chapters/${chapterId}/comments/${commentId}/like/`);
    return res.data;
  },
};
