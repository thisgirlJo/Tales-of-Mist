export type NotificationType =
  | "new_chapter"
  | "comment_reply"
  | "review_like"
  | "comment_like"
  | "follow"
  | "system";

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  is_read: boolean;
  entity_type: string;
  entity_id: string | null;
  url: string;
  created_at: string;
}
