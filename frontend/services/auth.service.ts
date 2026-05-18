import { api, tokenStorage } from "./api";
import type { AuthTokens, User } from "@/types/user";

interface RegisterPayload {
  email: string;
  username: string;
  password: string;
  password_confirm: string;
}

interface LoginPayload {
  email: string;
  password: string;
}

export const authService = {
  async register(data: RegisterPayload): Promise<{ success: boolean; message: string }> {
    const res = await api.post("/auth/register/", data);
    return res.data;
  },

  async login(data: LoginPayload): Promise<AuthTokens> {
    const res = await api.post<AuthTokens>("/auth/login/", data);
    tokenStorage.set(res.data.access, res.data.refresh);
    return res.data;
  },

  async logout(): Promise<void> {
    const refresh = tokenStorage.getRefresh();
    if (refresh) {
      try {
        await api.post("/auth/logout/", { refresh });
      } catch {
        // ignore — clear local state regardless
      }
    }
    tokenStorage.clear();
  },

  async getProfile(): Promise<User> {
    const res = await api.get<User>("/auth/profile/");
    return res.data;
  },

  async updateProfile(data: Partial<User["profile"]>): Promise<User> {
    const res = await api.patch<User>("/auth/profile/", { profile: data });
    return res.data;
  },

  async verifyEmail(token: string): Promise<{ success: boolean; message: string }> {
    const res = await api.post("/auth/verify-email/", { token });
    return res.data;
  },

  async requestPasswordReset(email: string): Promise<{ success: boolean }> {
    const res = await api.post("/auth/password/reset/", { email });
    return res.data;
  },
};
