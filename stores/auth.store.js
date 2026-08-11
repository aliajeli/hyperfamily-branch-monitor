import { create } from "zustand";

export const useAuthStore = create((set, get) => ({
  isAuthenticated: false,
  user: null,
  loading: false,
  error: null,

  // Login
  login: async (credentials) => {
    set({ loading: true, error: null });

    try {
      const result = await window.electron.auth.login(credentials);

      if (result.success) {
        set({
          isAuthenticated: true,
          user: result.user,
          loading: false,
        });
        return true;
      }

      throw new Error("Login failed");
    } catch (error) {
      set({
        error: error.message,
        loading: false,
        isAuthenticated: false,
      });
      return false;
    }
  },

  // Logout
  logout: () => {
    set({
      isAuthenticated: false,
      user: null,
      error: null,
    });
  },

  // Change Password
  changePassword: async (oldPassword, newPassword) => {
    set({ loading: true, error: null });

    try {
      const result = await window.electron.auth.changePassword({
        oldPassword,
        newPassword,
      });

      set({ loading: false });
      return result.success;
    } catch (error) {
      set({ error: error.message, loading: false });
      return false;
    }
  },

  // Check session
  checkSession: async () => {
    try {
      const user = await window.electron.auth.getSession();

      if (user) {
        set({ isAuthenticated: true, user });
      }
    } catch (error) {
      console.error("Session check failed:", error);
    }
  },
}));
