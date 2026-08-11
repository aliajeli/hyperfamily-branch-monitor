const { contextBridge, ipcRenderer } = require("electron");

// Expose protected methods that allow the renderer process to use ipcRenderer
contextBridge.exposeInMainWorld("electron", {
  // Database Operations
  db: {
    execute: (sql, params) => ipcRenderer.invoke("db:execute", sql, params),
    get: (sql, params) => ipcRenderer.invoke("db:get", sql, params),
    all: (sql, params) => ipcRenderer.invoke("db:all", sql, params),
  },

  // Authentication
  auth: {
    login: (credentials) => ipcRenderer.invoke("auth:login", credentials),
    changePassword: (data) => ipcRenderer.invoke("auth:changePassword", data),
    getSession: () => ipcRenderer.invoke("auth:getSession"),
  },

  // VPN Operations
  vpn: {
    connect: (config) => ipcRenderer.invoke("vpn:connect", config),
    disconnect: () => ipcRenderer.invoke("vpn:disconnect"),
    getStatus: () => ipcRenderer.invoke("vpn:status"),
    onStatusChange: (callback) =>
      ipcRenderer.on("vpn:status-changed", callback),
  },

  // Ping Operations
  ping: {
    start: (devices) => ipcRenderer.invoke("ping:start", devices),
    stop: () => ipcRenderer.invoke("ping:stop"),
    onUpdate: (callback) => ipcRenderer.on("ping:update", callback),
  },

  // Remote Connections
  remote: {
    rdp: (config) => ipcRenderer.invoke("remote:rdp", config),
    teamviewer: (config) => ipcRenderer.invoke("remote:teamviewer", config),
    winbox: (config) => ipcRenderer.invoke("remote:winbox", config),
    browser: (config) => ipcRenderer.invoke("remote:browser", config),
    termius: (config) => ipcRenderer.invoke("remote:termius", config),
  },

  // Settings
  settings: {
    get: (key) => ipcRenderer.invoke("settings:get", key),
    set: (key, value) => ipcRenderer.invoke("settings:set", key, value),
    getAll: () => ipcRenderer.invoke("settings:getAll"),
  },

  // Export/Import
  export: {
    excel: (data, filename) =>
      ipcRenderer.invoke("export:excel", data, filename),
    database: () => ipcRenderer.invoke("export:database"),
    import: (filepath) => ipcRenderer.invoke("import:database", filepath),
  },

  // Auto Update
  update: {
    check: () => ipcRenderer.invoke("update:check"),
    download: () => ipcRenderer.invoke("update:download"),
    install: () => ipcRenderer.invoke("update:install"),
    onProgress: (callback) => ipcRenderer.on("update:progress", callback),
  },

  // System
  system: {
    getVersion: () => ipcRenderer.invoke("system:version"),
    openExternal: (url) => ipcRenderer.invoke("system:openExternal", url),
    showSaveDialog: (options) =>
      ipcRenderer.invoke("system:showSaveDialog", options),
    showOpenDialog: (options) =>
      ipcRenderer.invoke("system:showOpenDialog", options),
  },
});

console.log("Preload script loaded successfully");
