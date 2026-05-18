import type { PublicUser } from "./user";

export interface Review {
  id: string;
  user: PublicUser;
  novel: string;
  content: string;
  rating: number;
  like_count: number;
  edited: boolean;
  is_liked: boolean;
  created_at: string;
  updated_at: string;
}
