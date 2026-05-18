import type { PublicUser } from "./user";

export type NovelStatus = "ongoing" | "completed" | "hiatus" | "dropped";

export interface Genre {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
}

export interface Novel {
  id: string;
  title: string;
  slug: string;
  description: string;
  cover_url: string;
  author: PublicUser;
  translator?: PublicUser;
  status: NovelStatus;
  is_premium: boolean;
  is_featured: boolean;
  view_count: number;
  chapter_count: number;
  bookmark_count: number;
  avg_rating: string;
  rating_count: number;
  genres: Genre[];
  tags?: Tag[];
  created_at: string;
  updated_at: string;
}

export interface PaginatedResponse<T> {
  success?: boolean;
  count: number;
  next: string | null;
  previous: string | null;
  total_pages: number;
  results: T[];
}
