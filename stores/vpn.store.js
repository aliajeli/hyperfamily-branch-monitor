import { create } from "zustand";

export const useVPNStore = create((set, get) => ({
  status: "disconnected", // disconnected, connecting, connected, error
  mode: null, // null, 'split', 'full'
  color: "red",
  error: null,

  // Connect VPN
  connect: async (mode = "full") => {
    set({ status: "connecting", error: null });

    try {
      const settings = await window.electron.settings.getAll();

      const config = {
        gateway: settings.vpn_gateway,
        port: settings.vpn_port,
        username: settings.vpn_user,
        password: settings.vpn_pass,
        mode,
      };

      const result = await window.electron.vpn.connect(config);

      set({
        status: result.status,
        mode: result.mode,
        color: result.mode === "split" ? "yellow" : "green",
      });

      return true;
    } catch (error) {
      set({
        status: "error",
        error: error.message,
        color: "red",
      });
      return false;
    }
  },

  // Disconnect VPN
  disconnect: async () => {
    try {
      await window.electron.vpn.disconnect();

      set({
        status: "disconnected",
        mode: null,
        color: "red",
        error: null,
      });

      return true;
    } catch (error) {
      set({ error: error.message });
      return false;
    }
  },

  // Get VPN status
  getStatus: async () => {
    try {
      const status = await window.electron.vpn.getStatus();
      set({
        status: status.status,
        mode: status.mode,
        color: status.color,
      });
    } catch (error) {
      console.error("VPN status error:", error);
    }
  },

  // Listen to status changes
  subscribeToStatusChanges: () => {
    window.electron.vpn.onStatusChange((event, status) => {
      set({
        status: status.status,
        mode: status.mode,
        color: status.color,
      });
    });
  },
}));
