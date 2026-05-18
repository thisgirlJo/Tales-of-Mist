import { create } from "zustand";

import { authService } from "@/services/auth.service";
import { tokenStorage } from "@/services/api";
import type { User } from "@/types/user";

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isHydrated: boolean;
  // actions
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setUser: (user: User | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: false,
  isHydrated: false,

  hydrate: async () => {
    if (!tokenStorage.getAccess()) {
      set({ isHydrated: true });
      return;
    }
    set({ isLoading: true });
    try {
      const user = await authService.getProfile();
      set({ user, isHydrated: true, isLoading: false });
    } catch {
      tokenStorage.clear();
      set({ user: null, isHydrated: true, isLoading: false });
    }
  },

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      await authService.login({ email, password });
      const user = await authService.getProfile();
      set({ user, isLoading: false });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    await authService.logout();
    set({ user: null });
  },

  refreshProfile: async () => {
    const user = await authService.getProfile();
    set({ user });
  },

  setUser: (user) => set({ user }),
}));
