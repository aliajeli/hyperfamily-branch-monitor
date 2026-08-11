const { exec, spawn } = require("child_process");
const { shell } = require("electron");
const db = require("../database");

class RemoteService {
  /**
   * Connect via RDP (Remote Desktop)
   */
  async connectRDP(config) {
    try {
      const { ip, username, password } = config;

      // Save credentials to Windows Credential Manager
      await this.saveWindowsCredential(ip, username, password);

      // Launch mstsc (Remote Desktop)
      return new Promise((resolve, reject) => {
        exec(`mstsc /v:${ip}`, (error) => {
          if (error) {
            console.error("RDP Error:", error);
            reject(error);
            return;
          }

          // Log audit
          db.execute(
            "INSERT INTO audit_logs (user, action, target) VALUES (?, ?, ?)",
            ["Admin", "RDP_CONNECT", ip],
          );

          resolve({ success: true, method: "RDP", target: ip });
        });
      });
    } catch (error) {
      console.error("RDP Connection Error:", error);
      throw error;
    }
  }

  /**
   * Save credentials to Windows Credential Manager
   */
  async saveWindowsCredential(target, username, password) {
    return new Promise((resolve, reject) => {
      const command = `cmdkey /generic:TERMSRV/${target} /user:${username} /pass:${password}`;

      exec(command, (error) => {
        if (error) {
          console.error("Credential Save Error:", error);
          reject(error);
          return;
        }
        resolve();
      });
    });
  }

  /**
   * Connect via TeamViewer
   */
  async connectTeamViewer(config) {
    try {
      const { id, password } = config;

      // Get TeamViewer path from settings
      const tvPath =
        db.settings.get("teamviewer_path") ||
        "C:\\Program Files\\TeamViewer\\TeamViewer.exe";

      return new Promise((resolve, reject) => {
        // TeamViewer command line
        const command = `"${tvPath}" -i ${id} -p ${password}`;

        exec(command, (error) => {
          if (error) {
            console.error("TeamViewer Error:", error);
            reject(error);
            return;
          }

          // Log audit
          db.execute(
            "INSERT INTO audit_logs (user, action, target) VALUES (?, ?, ?)",
            ["Admin", "TEAMVIEWER_CONNECT", id],
          );

          resolve({ success: true, method: "TeamViewer", target: id });
        });
      });
    } catch (error) {
      console.error("TeamViewer Connection Error:", error);
      throw error;
    }
  }

  /**
   * Connect via Winbox (MikroTik)
   */
  async connectWinbox(config) {
    try {
      const { ip, port, username, password } = config;

      // Get Winbox path from settings
      const winboxPath =
        db.settings.get("winbox_path") ||
        "C:\\Program Files\\Winbox\\winbox64.exe";
      const defaultPort = db.settings.get("winbox_port") || 8291;

      return new Promise((resolve, reject) => {
        // Winbox command line arguments
        const args = [ip, username, password, port || defaultPort];

        const process = spawn(winboxPath, args, {
          detached: true,
          stdio: "ignore",
        });

        process.unref();

        // Log audit
        db.execute(
          "INSERT INTO audit_logs (user, action, target) VALUES (?, ?, ?)",
          ["Admin", "WINBOX_CONNECT", `${ip}:${port || defaultPort}`],
        );

        resolve({
          success: true,
          method: "Winbox",
          target: `${ip}:${port || defaultPort}`,
        });
      });
    } catch (error) {
      console.error("Winbox Connection Error:", error);
      throw error;
    }
  }

  /**
   * Open in Browser
   */
  async openBrowser(config) {
    try {
      const { ip, username, password, protocol = "http" } = config;

      // Build URL with credentials
      let url = `${protocol}://${ip}`;

      if (username && password) {
        url = `${protocol}://${username}:${password}@${ip}`;
      }

      await shell.openExternal(url);

      // Log audit
      db.execute(
        "INSERT INTO audit_logs (user, action, target) VALUES (?, ?, ?)",
        ["Admin", "BROWSER_OPEN", ip],
      );

      return { success: true, method: "Browser", target: ip };
    } catch (error) {
      console.error("Browser Open Error:", error);
      throw error;
    }
  }

  /**
   * Connect via Termius (SSH)
   */
  async connectTermius(config) {
    try {
      const { ip, port = 22, username, password } = config;

      // Termius URL scheme
      // termius://username@host:port
      const termiusUrl = `termius://${username}@${ip}:${port}`;

      await shell.openExternal(termiusUrl);

      // Log audit
      db.execute(
        "INSERT INTO audit_logs (user, action, target) VALUES (?, ?, ?)",
        ["Admin", "TERMIUS_CONNECT", `${ip}:${port}`],
      );

      return { success: true, method: "Termius", target: `${ip}:${port}` };
    } catch (error) {
      console.error("Termius Connection Error:", error);
      throw error;
    }
  }
}

module.exports = RemoteService;
