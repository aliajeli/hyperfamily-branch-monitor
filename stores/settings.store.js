import { create } from "zustand";

export const useSettingsStore = create((set, get) => ({
  settings: {},
  credentials: [],
  loading: false,
  error: null,

  // Fetch all settings
  fetchSettings: async () => {
    set({ loading: true, error: null });

    try {
      const settings = await window.electron.settings.getAll();
      set({ settings, loading: false });
      return settings;
    } catch (error) {
      set({ error: error.message, loading: false });
      return {};
    }
  },

  // Update setting
  updateSetting: async (key, value) => {
    try {
      await window.electron.settings.set(key, value);

      set((state) => ({
        settings: {
          ...state.settings,
          [key]: value,
        },
      }));

      return true;
    } catch (error) {
      set({ error: error.message });
      return false;
    }
  },

  // Fetch credentials
  fetchCredentials: async () => {
    try {
      const credentials = await window.electron.db.all(
        "SELECT id, name, username FROM credentials",
      );
      set({ credentials });
      return credentials;
    } catch (error) {
      console.error("Fetch credentials error:", error);
      return [];
    }
  },

  // Add credential
  addCredential: async (credential) => {
    try {
      await window.electron.db.execute(
        "INSERT INTO credentials (name, username, password) VALUES (?, ?, ?)",
        [credential.name, credential.username, credential.password],
      );

      await get().fetchCredentials();
      return true;
    } catch (error) {
      set({ error: error.message });
      return false;
    }
  },

  // Delete credential
  deleteCredential: async (id) => {
    try {
      await window.electron.db.execute("DELETE FROM credentials WHERE id = ?", [
        id,
      ]);
      await get().fetchCredentials();
      return true;
    } catch (error) {
      set({ error: error.message });
      return false;
    }
  },
}));
