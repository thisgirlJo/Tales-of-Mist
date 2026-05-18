import { api } from "./api";
import type { Review } from "@/types/review";
import type { PaginatedResponse } from "@/types/novel";

export const reviewsService = {
  async list(slug: string): Promise<PaginatedResponse<Review>> {
    const res = await api.get<PaginatedResponse<Review>>(`/novels/${slug}/reviews/`);
    return res.data;
  },

  async create(slug: string, rating: number, content: string): Promise<Review> {
    const res = await api.post<Review>(`/novels/${slug}/reviews/`, { rating, content });
    return res.data;
  },

  async update(slug: string, reviewId: string, rating: number, content: string): Promise<Review> {
    const res = await api.patch<Review>(`/novels/${slug}/reviews/${reviewId}/`, {
      rating,
      content,
    });
    return res.data;
  },

  async remove(slug: string, reviewId: string): Promise<void> {
    await api.delete(`/novels/${slug}/reviews/${reviewId}/`);
  },

  async like(slug: string, reviewId: string): Promise<{ liked: boolean; like_count: number }> {
    const res = await api.post(`/novels/${slug}/reviews/${reviewId}/like/`);
    return res.data;
  },
};
