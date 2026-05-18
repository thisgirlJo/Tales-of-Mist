import type { PublicUser } from "./user";

export interface Comment {
  id: string;
  user: PublicUser;
  chapter: string;
  parent: string | null;
  content: string;
  like_count: number;
  is_pinned: boolean;
  edited: boolean;
  reply_count: number;
  is_liked: boolean;
  created_at: string;
  updated_at: string;
}
