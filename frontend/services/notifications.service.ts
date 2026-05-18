import { api } from "./api";
import type { Notification } from "@/types/notification";
import type { PaginatedResponse } from "@/types/novel";

export const notificationsService = {
  async list(unreadOnly = false): Promise<PaginatedResponse<Notification>> {
    const res = await api.get<PaginatedResponse<Notification>>("/notifications/", {
      params: unreadOnly ? { unread: 1 } : {},
    });
    return res.data;
  },

  async markRead(id: string): Promise<Notification> {
    const res = await api.patch<Notification>(`/notifications/${id}/`);
    return res.data;
  },

  async markAllRead(): Promise<void> {
    await api.post("/notifications/read-all/");
  },
};
