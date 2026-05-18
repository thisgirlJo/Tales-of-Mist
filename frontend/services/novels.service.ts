import { api } from "./api";
import type { Genre, Novel, PaginatedResponse, Tag } from "@/types/novel";

interface NovelListParams {
  page?: number;
  page_size?: number;
  status?: string;
  genre?: string;
  tag?: string;
  author?: string;
  is_premium?: boolean;
  is_featured?: boolean;
  search?: string;
  ordering?: string;
}

export const novelsService = {
  async list(params: NovelListParams = {}): Promise<PaginatedResponse<Novel>> {
    const res = await api.get<PaginatedResponse<Novel>>("/novels/", { params });
    return res.data;
  },

  async detail(slug: string): Promise<Novel> {
    const res = await api.get<Novel>(`/novels/${slug}/`);
    return res.data;
  },

  async trending(): Promise<Novel[]> {
    const res = await api.get<Novel[]>("/novels/trending/");
    return res.data;
  },

  async featured(): Promise<Novel[]> {
    const res = await api.get<Novel[]>("/novels/featured/");
    return res.data;
  },

  async search(q: string): Promise<Novel[]> {
    const res = await api.get<Novel[]>("/novels/search/", { params: { q } });
    return res.data;
  },

  async genres(): Promise<Genre[]> {
    const res = await api.get<Genre[]>("/novels/genres/");
    return res.data;
  },

  async tags(): Promise<Tag[]> {
    const res = await api.get<Tag[]>("/novels/tags/");
    return res.data;
  },

  async create(data: Partial<Novel>): Promise<Novel> {
    const res = await api.post<Novel>("/novels/", data);
    return res.data;
  },
};
