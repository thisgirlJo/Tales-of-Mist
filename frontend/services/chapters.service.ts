import { api } from "./api";
import type { Chapter, ChapterListItem } from "@/types/chapter";
import type { PaginatedResponse } from "@/types/novel";

export const chaptersService = {
  async listForNovel(slug: string): Promise<PaginatedResponse<ChapterListItem>> {
    const res = await api.get<PaginatedResponse<ChapterListItem>>(
      `/novels/${slug}/chapters/`
    );
    return res.data;
  },

  async getOne(slug: string, chapterNumber: number): Promise<Chapter> {
    const res = await api.get<Chapter>(`/novels/${slug}/chapters/${chapterNumber}/`);
    return res.data;
  },

  async create(slug: string, data: Partial<Chapter>): Promise<Chapter> {
    const res = await api.post<Chapter>(`/novels/${slug}/chapters/`, data);
    return res.data;
  },

  async update(slug: string, chapterNumber: number, data: Partial<Chapter>): Promise<Chapter> {
    const res = await api.patch<Chapter>(
      `/novels/${slug}/chapters/${chapterNumber}/`,
      data
    );
    return res.data;
  },
};

export const readingService = {
  async addBookmark(novelId: string, chapterId?: string, note: string = "") {
    const res = await api.post("/reading/bookmarks/", {
      novel: novelId,
      chapter: chapterId,
      note,
    });
    return res.data;
  },

  async removeBookmark(novelSlug: string) {
    await api.delete(`/reading/bookmarks/${novelSlug}/`);
  },

  async listBookmarks() {
    const res = await api.get("/reading/bookmarks/");
    return res.data;
  },

  async updateProgress(novelSlug: string, chapterId: string, progressPct: number) {
    const res = await api.post(`/reading/progress/${novelSlug}/`, {
      last_chapter: chapterId,
      progress_pct: progressPct,
    });
    return res.data;
  },
};
