import Database from 'better-sqlite3'
import { join } from 'path'
import { app } from 'electron'

let db: Database.Database

export function getDatabase(): Database.Database {
  if (!db) {
    const dbPath = join(app.getPath('userData'), 'nvr-manager.db')
    db = new Database(dbPath)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    initializeSchema()
  }
  return db
}

function initializeSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS nvrs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      port INTEGER NOT NULL DEFAULT 80,
      username TEXT,
      password TEXT,
      location TEXT,
      polling_interval INTEGER NOT NULL DEFAULT 60,
      notes TEXT,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS cameras (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nvr_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      port INTEGER DEFAULT 554,
      status TEXT NOT NULL DEFAULT 'unknown',
      last_seen DATETIME,
      ping_latency REAL,
      uptime_percent REAL DEFAULT 100.0,
      consecutive_failures INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (nvr_id) REFERENCES nvrs(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_cameras_nvr_id ON cameras(nvr_id);
    CREATE INDEX IF NOT EXISTS idx_cameras_ip_address ON cameras(ip_address);
    CREATE INDEX IF NOT EXISTS idx_cameras_status ON cameras(status);
    CREATE INDEX IF NOT EXISTS idx_nvrs_ip_address ON nvrs(ip_address);

    CREATE TABLE IF NOT EXISTS alert_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nvr_id INTEGER,
      camera_id INTEGER,
      event_type TEXT NOT NULL,
      message TEXT NOT NULL,
      details TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (nvr_id) REFERENCES nvrs(id) ON DELETE SET NULL,
      FOREIGN KEY (camera_id) REFERENCES cameras(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_alert_logs_nvr_id ON alert_logs(nvr_id);
    CREATE INDEX IF NOT EXISTS idx_alert_logs_camera_id ON alert_logs(camera_id);
    CREATE INDEX IF NOT EXISTS idx_alert_logs_event_type ON alert_logs(event_type);
    CREATE INDEX IF NOT EXISTS idx_alert_logs_created_at ON alert_logs(created_at);

    CREATE TABLE IF NOT EXISTS email_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nvr_id INTEGER NOT NULL UNIQUE,
      smtp_server TEXT,
      smtp_port INTEGER DEFAULT 587,
      username TEXT,
      password TEXT,
      sender_name TEXT,
      recipients TEXT,
      alert_trigger_minutes INTEGER DEFAULT 5,
      quiet_hours_enabled INTEGER DEFAULT 0,
      quiet_hours_start TEXT DEFAULT '22:00',
      quiet_hours_end TEXT DEFAULT '07:00',
      enabled INTEGER DEFAULT 0,
      FOREIGN KEY (nvr_id) REFERENCES nvrs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    INSERT OR IGNORE INTO app_settings (key, value) VALUES ('theme', 'dark');
    INSERT OR IGNORE INTO app_settings (key, value) VALUES ('launch_on_startup', 'false');
    INSERT OR IGNORE INTO app_settings (key, value) VALUES ('minimize_to_tray', 'true');
    INSERT OR IGNORE INTO app_settings (key, value) VALUES ('global_polling_interval', '60');
    INSERT OR IGNORE INTO app_settings (key, value) VALUES ('data_retention_days', '90');
  `)
}

export function closeDatabase(): void {
  if (db) {
    db.close()
  }
}
