const { exec, spawn } = require("child_process");
const { EventEmitter } = require("events");
const path = require("path");

class VPNService extends EventEmitter {
  constructor() {
    super();
    this.status = "disconnected"; // disconnected, connecting, connected, error
    this.mode = null; // null, 'split', 'full'
    this.process = null;
  }

  /**
   * Connect to VPN
   * @param {Object} config - { gateway, port, username, password, mode: 'split'|'full' }
   */
  async connect(config) {
    try {
      this.status = "connecting";
      this.mode = config.mode || "full";

      if (this.mode === "full") {
        // Full VPN connection using FortiClient
        await this.connectFortiClient(config);
      } else {
        // Split tunneling using custom proxy
        await this.connectSplitTunnel(config);
      }

      this.status = "connected";
      this.emit("statusChanged", this.getStatus());

      return { success: true, status: this.status, mode: this.mode };
    } catch (error) {
      this.status = "error";
      this.emit("statusChanged", this.getStatus());
      throw error;
    }
  }

  /**
   * Connect using FortiClient SSL VPN
   */
  async connectFortiClient(config) {
    return new Promise((resolve, reject) => {
      // FortiClient CLI path
      const fortiClientPath =
        "C:\\Program Files\\Fortinet\\FortiClient\\FortiClient.exe";

      // Build connection command
      const command = `"${fortiClientPath}" connect -s "${config.gateway}:${config.port}" -u "${config.username}" -p "${config.password}"`;

      exec(command, (error, stdout, stderr) => {
        if (error) {
          console.error("FortiClient Connection Error:", error);
          reject(error);
          return;
        }

        console.log("FortiClient Connected:", stdout);

        // Wait for connection to establish
        setTimeout(() => {
          this.checkFortiClientStatus()
            .then((isConnected) => {
              if (isConnected) {
                resolve();
              } else {
                reject(new Error("Failed to establish VPN connection"));
              }
            })
            .catch(reject);
        }, 3000);
      });
    });
  }

  /**
   * Check FortiClient connection status
   */
  async checkFortiClientStatus() {
    return new Promise((resolve) => {
      exec("netsh interface show interface", (error, stdout) => {
        if (error) {
          resolve(false);
          return;
        }

        // Check if FortiSSLVPN interface exists and is connected
        const isConnected =
          stdout.includes("FortiSSLVPN") && stdout.includes("Connected");
        resolve(isConnected);
      });
    });
  }

  /**
   * Split Tunnel VPN (only route specific IPs through VPN)
   */
  async connectSplitTunnel(config) {
    return new Promise((resolve, reject) => {
      // This is a simplified version
      // In production, you'd use OpenVPN or WireGuard with custom routing

      const openVpnPath = "C:\\Program Files\\OpenVPN\\bin\\openvpn.exe";
      const configFile = path.join(
        require("electron").app.getPath("userData"),
        "vpn-config.ovpn",
      );

      // Create OpenVPN config file with split tunneling
      const fs = require("fs");
      const vpnConfig = `
client
dev tun
proto udp
remote ${config.gateway} ${config.port}
resolv-retry infinite
nobind
persist-key
persist-tun
auth-user-pass
cipher AES-256-CBC
auth SHA256
comp-lzo
verb 3

# Split tunneling - only route specific networks
route-nopull
route 192.168.0.0 255.255.0.0
route 10.0.0.0 255.0.0.0
`;

      fs.writeFileSync(configFile, vpnConfig);

      // Create auth file
      const authFile = path.join(
        require("electron").app.getPath("userData"),
        "vpn-auth.txt",
      );
      fs.writeFileSync(authFile, `${config.username}\n${config.password}`);

      // Start OpenVPN process
      this.process = spawn(openVpnPath, [
        "--config",
        configFile,
        "--auth-user-pass",
        authFile,
      ]);

      this.process.stdout.on("data", (data) => {
        console.log("VPN Output:", data.toString());
        if (data.toString().includes("Initialization Sequence Completed")) {
          resolve();
        }
      });

      this.process.stderr.on("data", (data) => {
        console.error("VPN Error:", data.toString());
      });

      this.process.on("error", (error) => {
        console.error("VPN Process Error:", error);
        reject(error);
      });

      // Timeout after 30 seconds
      setTimeout(() => {
        if (this.status === "connecting") {
          reject(new Error("VPN connection timeout"));
        }
      }, 30000);
    });
  }

  /**
   * Disconnect from VPN
   */
  async disconnect() {
    try {
      if (this.mode === "full") {
        // Disconnect FortiClient
        const fortiClientPath =
          "C:\\Program Files\\Fortinet\\FortiClient\\FortiClient.exe";
        await new Promise((resolve) => {
          exec(`"${fortiClientPath}" disconnect`, () => resolve());
        });
      } else if (this.process) {
        // Kill OpenVPN process
        this.process.kill();
        this.process = null;
      }

      this.status = "disconnected";
      this.mode = null;
      this.emit("statusChanged", this.getStatus());

      return { success: true, status: this.status };
    } catch (error) {
      console.error("VPN Disconnect Error:", error);
      throw error;
    }
  }

  /**
   * Get current VPN status
   */
  getStatus() {
    return {
      status: this.status,
      mode: this.mode,
      color:
        this.status === "connected"
          ? this.mode === "split"
            ? "yellow"
            : "green"
          : this.status === "connecting"
            ? "blue"
            : "red",
    };
  }
}

module.exports = VPNService;
