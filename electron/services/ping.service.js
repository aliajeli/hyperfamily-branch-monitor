const { exec } = require("child_process");
const { EventEmitter } = require("events");
const db = require("../database");

class PingService extends EventEmitter {
  constructor() {
    super();
    this.isRunning = false;
    this.devices = [];
    this.interval = null;
    this.pingInterval = 3000; // 3 seconds default
  }

  /**
   * Start monitoring devices
   */
  async start(devices) {
    if (this.isRunning) {
      await this.stop();
    }

    this.devices = devices;
    this.isRunning = true;

    // Get ping interval from settings
    const settings = db.settings.get("ping_interval");
    if (settings) {
      this.pingInterval = settings * 1000;
    }

    // Start immediate ping
    this.pingAllDevices();

    // Set interval
    this.interval = setInterval(() => {
      this.pingAllDevices();
    }, this.pingInterval);

    return { success: true, interval: this.pingInterval };
  }

  /**
   * Stop monitoring
   */
  async stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.isRunning = false;
    this.devices = [];
    return { success: true };
  }

  /**
   * Ping all devices
   */
  async pingAllDevices() {
    const results = await Promise.all(
      this.devices.map((device) => this.pingDevice(device)),
    );

    // Emit update event
    this.emit("update", results);

    // Save to database
    this.saveToDatabase(results);

    return results;
  }

  /**
   * Ping single device
   */
  async pingDevice(device) {
    return new Promise((resolve) => {
      const startTime = Date.now();

      // Windows ping command
      exec(`ping -n 1 -w 1000 ${device.ip}`, (error, stdout) => {
        const endTime = Date.now();
        const pingTime = endTime - startTime;

        let status = "offline";
        let responseTime = null;

        if (!error && stdout.includes("Reply from")) {
          status = "online";

          // Extract response time from ping output
          const match = stdout.match(/time[=<](\d+)ms/);
          if (match) {
            responseTime = parseInt(match[1]);
          } else {
            responseTime = pingTime;
          }
        }

        resolve({
          deviceId: device.id,
          ip: device.ip,
          name: device.name || device.ip,
          status,
          pingTime: responseTime,
          timestamp: new Date().toISOString(),
        });
      });
    });
  }

  /**
   * Save ping results to database
   */
  saveToDatabase(results) {
    const stmt = db.execute(
      "INSERT INTO ping_history (device_id, ping_time, status) VALUES (?, ?, ?)",
    );

    results.forEach((result) => {
      try {
        stmt.run(result.deviceId, result.pingTime, result.status);
      } catch (error) {
        console.error("Error saving ping result:", error);
      }
    });

    // Clean old ping history (keep only last 1000 per device)
    db.execute(`
      DELETE FROM ping_history 
      WHERE id NOT IN (
        SELECT id FROM ping_history 
        ORDER BY timestamp DESC 
        LIMIT 1000
      )
    `);

    // Update uptime statistics (daily)
    this.updateUptimeStats(results);
  }

  /**
   * Update daily uptime statistics
   */
  updateUptimeStats(results) {
    const today = new Date().toISOString().split("T")[0];

    results.forEach((result) => {
      // Get today's stats
      const stats = db.get(
        "SELECT * FROM uptime_logs WHERE device_id = ? AND date = ?",
        [result.deviceId, today],
      );

      if (stats) {
        // Update existing stats
        const totalChecks = stats.total_checks + 1;
        const successfulChecks =
          stats.successful_checks + (result.status === "online" ? 1 : 0);
        const uptimePercent = (successfulChecks / totalChecks) * 100;

        db.execute(
          "UPDATE uptime_logs SET total_checks = ?, successful_checks = ?, uptime_percent = ? WHERE id = ?",
          [totalChecks, successfulChecks, uptimePercent, stats.id],
        );
      } else {
        // Create new stats
        const uptimePercent = result.status === "online" ? 100 : 0;

        db.execute(
          "INSERT INTO uptime_logs (device_id, total_checks, successful_checks, uptime_percent, date) VALUES (?, ?, ?, ?, ?)",
          [
            result.deviceId,
            1,
            result.status === "online" ? 1 : 0,
            uptimePercent,
            today,
          ],
        );
      }
    });
  }

  /**
   * Get ping history for device
   */
  async getHistory(deviceId, limit = 30) {
    return db.all(
      "SELECT * FROM ping_history WHERE device_id = ? ORDER BY timestamp DESC LIMIT ?",
      [deviceId, limit],
    );
  }

  /**
   * Get uptime stats for device
   */
  async getUptimeStats(deviceId, days = 30) {
    return db.all(
      "SELECT * FROM uptime_logs WHERE device_id = ? ORDER BY date DESC LIMIT ?",
      [deviceId, days],
    );
  }
}

module.exports = PingService;
