import { api } from "./api";

interface PlatformStats {
  users: {
    total: number;
    active: number;
    verified: number;
    new_30d: number;
    new_24h: number;
    by_role: Array<{ role: string; count: number }>;
  };
  novels: {
    total: number;
    featured: number;
    premium: number;
    by_status: Array<{ status: string; count: number }>;
    total_views: number;
  };
  chapters: { total: number; premium: number };
  revenue: { total_cents: number; transactions_30d: number };
  reports: { pending: number };
}

interface AdminReport {
  id: string;
  content_type: string;
  content_id: string;
  reason: string;
  description: string;
  status: "pending" | "resolved" | "dismissed";
  reporter_id: string | null;
  created_at: string;
}

export const adminService = {
  async stats(): Promise<PlatformStats> {
    const res = await api.get<PlatformStats>("/admin/analytics/");
    return res.data;
  },

  async listReports(status?: string): Promise<{ count: number; results: AdminReport[] }> {
    const res = await api.get("/admin/reports/", { params: status ? { status } : {} });
    return res.data;
  },

  async resolveReport(id: string, status: "resolved" | "dismissed") {
    const res = await api.patch(`/admin/reports/${id}/`, { status });
    return res.data;
  },

  async banUser(userId: string) {
    const res = await api.patch(`/admin/users/${userId}/ban/`);
    return res.data;
  },

  async unbanUser(userId: string) {
    const res = await api.patch(`/admin/users/${userId}/unban/`);
    return res.data;
  },

  async setUserRole(userId: string, role: string) {
    const res = await api.patch(`/admin/users/${userId}/`, { role });
    return res.data;
  },

  async featureNovel(novelId: string, isFeatured: boolean) {
    const res = await api.patch(`/admin/novels/${novelId}/`, { is_featured: isFeatured });
    return res.data;
  },
};

export type { PlatformStats, AdminReport };
