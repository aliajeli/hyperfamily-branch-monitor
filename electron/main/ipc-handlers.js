const { ipcMain, shell, dialog } = require("electron");
const path = require("path");

// Import Services (will create these next)
const db = require("../database");
const VPNService = require("../services/vpn.service");
const PingService = require("../services/ping.service");
const RemoteService = require("../services/remote.service");

// Initialize services
const vpnService = new VPNService();
const pingService = new PingService();
const remoteService = new RemoteService();

// ==================== DATABASE ====================
ipcMain.handle("db:execute", async (event, sql, params) => {
  try {
    return db.execute(sql, params);
  } catch (error) {
    console.error("DB Execute Error:", error);
    throw error;
  }
});

ipcMain.handle("db:get", async (event, sql, params) => {
  try {
    return db.get(sql, params);
  } catch (error) {
    console.error("DB Get Error:", error);
    throw error;
  }
});

ipcMain.handle("db:all", async (event, sql, params) => {
  try {
    return db.all(sql, params);
  } catch (error) {
    console.error("DB All Error:", error);
    throw error;
  }
});

// ==================== AUTHENTICATION ====================
ipcMain.handle("auth:login", async (event, credentials) => {
  try {
    return await db.auth.login(credentials);
  } catch (error) {
    console.error("Login Error:", error);
    throw error;
  }
});

ipcMain.handle("auth:changePassword", async (event, data) => {
  try {
    return await db.auth.changePassword(data);
  } catch (error) {
    console.error("Change Password Error:", error);
    throw error;
  }
});

ipcMain.handle("auth:getSession", async () => {
  try {
    return await db.auth.getSession();
  } catch (error) {
    console.error("Get Session Error:", error);
    throw error;
  }
});

// ==================== VPN ====================
ipcMain.handle("vpn:connect", async (event, config) => {
  try {
    const result = await vpnService.connect(config);
    event.sender.send("vpn:status-changed", result);
    return result;
  } catch (error) {
    console.error("VPN Connect Error:", error);
    throw error;
  }
});

ipcMain.handle("vpn:disconnect", async (event) => {
  try {
    const result = await vpnService.disconnect();
    event.sender.send("vpn:status-changed", result);
    return result;
  } catch (error) {
    console.error("VPN Disconnect Error:", error);
    throw error;
  }
});

ipcMain.handle("vpn:status", async () => {
  try {
    return await vpnService.getStatus();
  } catch (error) {
    console.error("VPN Status Error:", error);
    throw error;
  }
});

// ==================== PING ====================
ipcMain.handle("ping:start", async (event, devices) => {
  try {
    pingService.on("update", (data) => {
      event.sender.send("ping:update", data);
    });
    return await pingService.start(devices);
  } catch (error) {
    console.error("Ping Start Error:", error);
    throw error;
  }
});

ipcMain.handle("ping:stop", async () => {
  try {
    return await pingService.stop();
  } catch (error) {
    console.error("Ping Stop Error:", error);
    throw error;
  }
});

// ==================== REMOTE CONNECTIONS ====================
ipcMain.handle("remote:rdp", async (event, config) => {
  try {
    return await remoteService.connectRDP(config);
  } catch (error) {
    console.error("RDP Connect Error:", error);
    throw error;
  }
});

ipcMain.handle("remote:teamviewer", async (event, config) => {
  try {
    return await remoteService.connectTeamViewer(config);
  } catch (error) {
    console.error("TeamViewer Connect Error:", error);
    throw error;
  }
});

ipcMain.handle("remote:winbox", async (event, config) => {
  try {
    return await remoteService.connectWinbox(config);
  } catch (error) {
    console.error("Winbox Connect Error:", error);
    throw error;
  }
});

ipcMain.handle("remote:browser", async (event, config) => {
  try {
    return await remoteService.openBrowser(config);
  } catch (error) {
    console.error("Browser Open Error:", error);
    throw error;
  }
});

ipcMain.handle("remote:termius", async (event, config) => {
  try {
    return await remoteService.connectTermius(config);
  } catch (error) {
    console.error("Termius Connect Error:", error);
    throw error;
  }
});

// ==================== SETTINGS ====================
ipcMain.handle("settings:get", async (event, key) => {
  try {
    return await db.settings.get(key);
  } catch (error) {
    console.error("Settings Get Error:", error);
    throw error;
  }
});

ipcMain.handle("settings:set", async (event, key, value) => {
  try {
    return await db.settings.set(key, value);
  } catch (error) {
    console.error("Settings Set Error:", error);
    throw error;
  }
});

ipcMain.handle("settings:getAll", async () => {
  try {
    return await db.settings.getAll();
  } catch (error) {
    console.error("Settings GetAll Error:", error);
    throw error;
  }
});

// ==================== EXPORT/IMPORT ====================
ipcMain.handle("export:excel", async (event, data, filename) => {
  try {
    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Devices");

    // Add headers and data
    worksheet.columns = data.headers;
    worksheet.addRows(data.rows);

    // Save file
    const { filePath } = await dialog.showSaveDialog({
      title: "Save Excel File",
      defaultPath: filename,
      filters: [{ name: "Excel Files", extensions: ["xlsx"] }],
    });

    if (filePath) {
      await workbook.xlsx.writeFile(filePath);
      return { success: true, path: filePath };
    }
    return { success: false };
  } catch (error) {
    console.error("Export Excel Error:", error);
    throw error;
  }
});

// ==================== SYSTEM ====================
ipcMain.handle("system:version", () => {
  return require("../../package.json").version;
});

ipcMain.handle("system:openExternal", async (event, url) => {
  return await shell.openExternal(url);
});

ipcMain.handle("system:showSaveDialog", async (event, options) => {
  return await dialog.showSaveDialog(options);
});

ipcMain.handle("system:showOpenDialog", async (event, options) => {
  return await dialog.showOpenDialog(options);
});

console.log("IPC Handlers registered successfully");
