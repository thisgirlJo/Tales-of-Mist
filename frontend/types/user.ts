export type UserRole = "reader" | "author" | "translator" | "moderator" | "admin";

export interface Profile {
  display_name: string;
  bio: string;
  avatar_url: string;
  website: string;
  social_links: Record<string, string>;
  reading_stats: Record<string, unknown>;
}

export interface User {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  is_verified: boolean;
  coins: number;
  created_at: string;
  profile?: Profile;
}

export interface PublicUser {
  id: string;
  username: string;
  role: UserRole;
  created_at: string;
  profile?: Profile;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}
