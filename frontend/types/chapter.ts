export type ChapterStatus = "draft" | "scheduled" | "published";

export interface ChapterListItem {
  id: string;
  chapter_number: number;
  title: string;
  word_count: number;
  is_premium: boolean;
  coin_cost: number;
  status: ChapterStatus;
  published_at: string | null;
  view_count: number;
  created_at: string;
}

export interface Chapter extends ChapterListItem {
  novel: string;
  content: string;
  scheduled_at: string | null;
  updated_at: string;
}
