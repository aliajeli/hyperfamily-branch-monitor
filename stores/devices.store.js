import { create } from "zustand";

export const useDevicesStore = create((set, get) => ({
  branches: [],
  devices: [],
  pingData: {},
  loading: false,
  error: null,

  // Fetch all branches
  fetchBranches: async () => {
    set({ loading: true, error: null });

    try {
      const branches = await window.electron.db.all(
        "SELECT * FROM branches ORDER BY name",
      );
      set({ branches, loading: false });
      return branches;
    } catch (error) {
      set({ error: error.message, loading: false });
      return [];
    }
  },

  // Fetch devices by branch
  fetchDevicesByBranch: async (branchId) => {
    try {
      const devices = await window.electron.db.all(
        "SELECT * FROM devices WHERE branch_id = ? ORDER BY device_type, name",
        [branchId],
      );
      return devices;
    } catch (error) {
      console.error("Fetch devices error:", error);
      return [];
    }
  },

  // Fetch all devices
  fetchAllDevices: async () => {
    set({ loading: true, error: null });

    try {
      const devices = await window.electron.db.all(
        "SELECT * FROM devices ORDER BY branch_id, device_type",
      );
      set({ devices, loading: false });
      return devices;
    } catch (error) {
      set({ error: error.message, loading: false });
      return [];
    }
  },

  // Add device
  addDevice: async (device) => {
    try {
      await window.electron.db.execute(
        `INSERT INTO devices (
          branch_id, device_type, model, name, location, ip, port,
          asset_code, connection_type, connection_port, hostname, user,
          domain, version, terminal_id, acceptance_id, checkout_number,
          esxi_version, brand, is_dashboard_visible
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          device.branch_id,
          device.device_type,
          device.model,
          device.name,
          device.location,
          device.ip,
          device.port,
          device.asset_code,
          device.connection_type,
          device.connection_port,
          device.hostname,
          device.user,
          device.domain,
          device.version,
          device.terminal_id,
          device.acceptance_id,
          device.checkout_number,
          device.esxi_version,
          device.brand,
          device.is_dashboard_visible ? 1 : 0,
        ],
      );

      // Refresh devices list
      await get().fetchAllDevices();
      return true;
    } catch (error) {
      set({ error: error.message });
      return false;
    }
  },

  // Update device
  updateDevice: async (id, device) => {
    try {
      await window.electron.db.execute(
        `UPDATE devices SET
          model = ?, name = ?, location = ?, ip = ?, port = ?,
          asset_code = ?, connection_type = ?, connection_port = ?,
          hostname = ?, user = ?, domain = ?, version = ?,
          terminal_id = ?, acceptance_id = ?, checkout_number = ?,
          esxi_version = ?, brand = ?, is_dashboard_visible = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?`,
        [
          device.model,
          device.name,
          device.location,
          device.ip,
          device.port,
          device.asset_code,
          device.connection_type,
          device.connection_port,
          device.hostname,
          device.user,
          device.domain,
          device.version,
          device.terminal_id,
          device.acceptance_id,
          device.checkout_number,
          device.esxi_version,
          device.brand,
          device.is_dashboard_visible ? 1 : 0,
          id,
        ],
      );

      await get().fetchAllDevices();
      return true;
    } catch (error) {
      set({ error: error.message });
      return false;
    }
  },

  // Delete device
  deleteDevice: async (id) => {
    try {
      await window.electron.db.execute("DELETE FROM devices WHERE id = ?", [
        id,
      ]);
      await get().fetchAllDevices();
      return true;
    } catch (error) {
      set({ error: error.message });
      return false;
    }
  },

  // Start ping monitoring
  startPingMonitoring: async (devices) => {
    try {
      await window.electron.ping.start(devices);

      // Subscribe to ping updates
      window.electron.ping.onUpdate((event, results) => {
        const pingData = {};
        results.forEach((result) => {
          pingData[result.deviceId] = result;
        });
        set({ pingData });
      });

      return true;
    } catch (error) {
      console.error("Ping monitoring error:", error);
      return false;
    }
  },

  // Stop ping monitoring
  stopPingMonitoring: async () => {
    try {
      await window.electron.ping.stop();
      set({ pingData: {} });
      return true;
    } catch (error) {
      console.error("Stop ping error:", error);
      return false;
    }
  },
}));
