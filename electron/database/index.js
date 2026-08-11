const Database = require("better-sqlite3");
const path = require("path");
const { app } = require("electron");
const bcryptjs = require("bcryptjs");
const fs = require("fs");

// Database path
const dbPath = path.join(app.getPath("userData"), "hyperfamily.db");
console.log("Database Path:", dbPath);

// Create database connection
const db = new Database(dbPath, { verbose: console.log });
db.pragma("journal_mode = WAL");

// ==================== MIGRATIONS ====================
function runMigrations() {
  // Create tables
  db.exec(`
    -- Users/Auth
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Branches
    CREATE TABLE IF NOT EXISTS branches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT UNIQUE NOT NULL,
      link1 TEXT,
      ip_link1 TEXT,
      link2 TEXT,
      ip_link2 TEXT,
      manager_name TEXT,
      manager_tell TEXT,
      deputy_name TEXT,
      deputy_tell TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Devices
    CREATE TABLE IF NOT EXISTS devices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER NOT NULL,
      device_type TEXT NOT NULL,
      model TEXT,
      name TEXT,
      location TEXT,
      ip TEXT NOT NULL,
      port INTEGER,
      asset_code TEXT,
      connection_type TEXT,
      connection_port INTEGER,
      hostname TEXT,
      user TEXT,
      domain TEXT,
      version TEXT,
      terminal_id TEXT,
      acceptance_id TEXT,
      checkout_number INTEGER,
      esxi_version TEXT,
      brand TEXT,
      is_dashboard_visible BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
    );

    -- Credentials
    CREATE TABLE IF NOT EXISTS credentials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      username TEXT NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Device Type Credentials (Many-to-Many)
    CREATE TABLE IF NOT EXISTS device_credentials (
      device_type TEXT NOT NULL,
      credential_id INTEGER NOT NULL,
      PRIMARY KEY (device_type, credential_id),
      FOREIGN KEY (credential_id) REFERENCES credentials(id) ON DELETE CASCADE
    );

    -- Ping History
    CREATE TABLE IF NOT EXISTS ping_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id INTEGER NOT NULL,
      ping_time INTEGER,
      status TEXT NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
    );

    -- Uptime Logs
    CREATE TABLE IF NOT EXISTS uptime_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id INTEGER NOT NULL,
      uptime_percent REAL,
      total_checks INTEGER,
      successful_checks INTEGER,
      date DATE NOT NULL,
      FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
    );

    -- Settings
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Audit Logs
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT,
      details TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Create indexes
    CREATE INDEX IF NOT EXISTS idx_devices_branch ON devices(branch_id);
    CREATE INDEX IF NOT EXISTS idx_devices_type ON devices(device_type);
    CREATE INDEX IF NOT EXISTS idx_ping_device ON ping_history(device_id);
    CREATE INDEX IF NOT EXISTS idx_ping_timestamp ON ping_history(timestamp);
    CREATE INDEX IF NOT EXISTS idx_uptime_device ON uptime_logs(device_id);
    CREATE INDEX IF NOT EXISTS idx_uptime_date ON uptime_logs(date);
  `);

  // Insert default admin user
  const adminExists = db
    .prepare("SELECT id FROM users WHERE username = ?")
    .get("Admin");
  if (!adminExists) {
    const hashedPassword = bcryptjs.hashSync("Admin", 10);
    db.prepare("INSERT INTO users (username, password) VALUES (?, ?)").run(
      "Admin",
      hashedPassword,
    );
    console.log("Default admin user created");
  }

  // Insert default settings
  const defaultSettings = {
    theme: "aurora",
    ping_interval: 3,
    ping_history_count: 30,
    teamviewer_path: "C:\\Program Files\\TeamViewer\\TeamViewer.exe",
    teamviewer_password: "",
    winbox_path: "C:\\Program Files\\Winbox\\winbox.exe",
    winbox_port: 8291,
    vpn_gateway: "",
    vpn_port: 443,
    vpn_user: "",
    vpn_pass: "",
  };

  const settingsStmt = db.prepare(
    "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
  );
  for (const [key, value] of Object.entries(defaultSettings)) {
    settingsStmt.run(key, JSON.stringify(value));
  }

  console.log("Database migrations completed");
}

// Run migrations
runMigrations();

// ==================== DATABASE API ====================
const dbAPI = {
  // Execute query
  execute: (sql, params = []) => {
    return db.prepare(sql).run(params);
  },

  // Get single row
  get: (sql, params = []) => {
    return db.prepare(sql).get(params);
  },

  // Get all rows
  all: (sql, params = []) => {
    return db.prepare(sql).all(params);
  },

  // Authentication
  auth: {
    login: ({ username, password }) => {
      const user = db
        .prepare("SELECT * FROM users WHERE username = ?")
        .get(username);
      if (!user) {
        throw new Error("Invalid credentials");
      }

      const isValid = bcryptjs.compareSync(password, user.password);
      if (!isValid) {
        throw new Error("Invalid credentials");
      }

      // Log audit
      db.prepare("INSERT INTO audit_logs (user, action) VALUES (?, ?)").run(
        username,
        "LOGIN",
      );

      return {
        success: true,
        user: { id: user.id, username: user.username },
      };
    },

    changePassword: ({ oldPassword, newPassword }) => {
      const user = db
        .prepare("SELECT * FROM users WHERE username = ?")
        .get("Admin");

      const isValid = bcryptjs.compareSync(oldPassword, user.password);
      if (!isValid) {
        throw new Error("Invalid old password");
      }

      const hashedPassword = bcryptjs.hashSync(newPassword, 10);
      db.prepare(
        "UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      ).run(hashedPassword, user.id);

      // Log audit
      db.prepare("INSERT INTO audit_logs (user, action) VALUES (?, ?)").run(
        "Admin",
        "PASSWORD_CHANGE",
      );

      return { success: true };
    },

    getSession: () => {
      const user = db
        .prepare("SELECT id, username FROM users WHERE username = ?")
        .get("Admin");
      return user || null;
    },
  },

  // Settings
  settings: {
    get: (key) => {
      const setting = db
        .prepare("SELECT value FROM settings WHERE key = ?")
        .get(key);
      return setting ? JSON.parse(setting.value) : null;
    },

    set: (key, value) => {
      db.prepare(
        "INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)",
      ).run(key, JSON.stringify(value));
      return { success: true };
    },

    getAll: () => {
      const settings = db.prepare("SELECT key, value FROM settings").all();
      const result = {};
      settings.forEach(({ key, value }) => {
        result[key] = JSON.parse(value);
      });
      return result;
    },
  },
};

module.exports = dbAPI;
