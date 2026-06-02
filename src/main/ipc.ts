import { ipcMain, BrowserWindow } from 'electron'
import { getDatabase } from './database'
import { pollAllCameras, restartPolling } from './poller'
import { testEmailConfig } from './mailer'

export function registerIpcHandlers(mainWindow: BrowserWindow): void {
  const db = getDatabase()

  ipcMain.handle('nvr:list', () => {
    return db.prepare('SELECT * FROM nvrs ORDER BY name').all()
  })

  ipcMain.handle('nvr:get', (_e, id: number) => {
    return db.prepare('SELECT * FROM nvrs WHERE id = ?').get(id)
  })

  ipcMain.handle('nvr:create', (_e, data) => {
    const stmt = db.prepare(
      `INSERT INTO nvrs (name, ip_address, port, username, password, location, polling_interval, notes, enabled)
       VALUES (@name, @ipAddress, @port, @username, @password, @location, @pollingInterval, @notes, @enabled)`
    )
    const result = stmt.run(data)
    const nvrId = result.lastInsertRowid as number

    const cameraStmt = db.prepare(
      `INSERT INTO cameras (nvr_id, name, ip_address, port) VALUES (?, ?, ?, ?)`
    )
    const defaultCameras = [
      { name: `${data.name} - Main`, ip: data.ipAddress, port: 554 },
      { name: `${data.name} - Secondary`, ip: data.ipAddress, port: 554 }
    ]
    for (const cam of defaultCameras) {
      cameraStmt.run(nvrId, cam.name, cam.ip, cam.port)
    }

    restartPolling(mainWindow)
    return nvrId
  })

  ipcMain.handle('nvr:update', (_e, id: number, data) => {
    db.prepare(
      `UPDATE nvrs SET name=@name, ip_address=@ipAddress, port=@port, username=@username,
       password=@password, location=@location, polling_interval=@pollingInterval,
       notes=@notes, enabled=@enabled, updated_at=CURRENT_TIMESTAMP WHERE id=@id`
    ).run({ ...data, id })
    restartPolling(mainWindow)
  })

  ipcMain.handle('nvr:delete', (_e, id: number) => {
    db.prepare('DELETE FROM nvrs WHERE id = ?').run(id)
    restartPolling(mainWindow)
  })

  ipcMain.handle('camera:list', (_e, nvrId?: number) => {
    if (nvrId) {
      return db.prepare('SELECT c.*, n.name as nvr_name FROM cameras c JOIN nvrs n ON c.nvr_id = n.id WHERE c.nvr_id = ? ORDER BY c.name').all(nvrId)
    }
    return db.prepare('SELECT c.*, n.name as nvr_name FROM cameras c JOIN nvrs n ON c.nvr_id = n.id ORDER BY n.name, c.name').all()
  })

  ipcMain.handle('camera:update', (_e, id: number, data) => {
    db.prepare(
      `UPDATE cameras SET name=@name, ip_address=@ipAddress, port=@port WHERE id=@id`
    ).run({ ...data, id })
  })

  ipcMain.handle('camera:delete', (_e, id: number) => {
    db.prepare('DELETE FROM cameras WHERE id = ?').run(id)
  })

  ipcMain.handle('nvr:stats', () => {
    const totalNvrs = (db.prepare('SELECT COUNT(*) as count FROM nvrs').get() as any).count
    const totalCameras = (db.prepare('SELECT COUNT(*) as count FROM cameras').get() as any).count
    const onlineCameras = (db.prepare("SELECT COUNT(*) as count FROM cameras WHERE status = 'online'").get() as any).count
    const offlineCameras = (db.prepare("SELECT COUNT(*) as count FROM cameras WHERE status = 'offline'").get() as any).count
    return { totalNvrs, totalCameras, onlineCameras, offlineCameras }
  })

  ipcMain.handle('alert:list', (_e, { nvrId, eventType, startDate, endDate, page, pageSize }) => {
    page = page || 1
    pageSize = pageSize || 50
    const conditions: string[] = []
    const params: any[] = []

    if (nvrId) { conditions.push('al.nvr_id = ?'); params.push(nvrId) }
    if (eventType) { conditions.push('al.event_type = ?'); params.push(eventType) }
    if (startDate) { conditions.push('al.created_at >= ?'); params.push(startDate) }
    if (endDate) { conditions.push('al.created_at <= ?'); params.push(endDate) }

    const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''
    const offset = (page - 1) * pageSize

    const total = (db.prepare(`SELECT COUNT(*) as count FROM alert_logs al ${where}`).get(...params) as any).count
    const items = db
      .prepare(
        `SELECT al.*, n.name as nvr_name, c.name as camera_name
         FROM alert_logs al
         LEFT JOIN nvrs n ON al.nvr_id = n.id
         LEFT JOIN cameras c ON al.camera_id = c.id
         ${where}
         ORDER BY al.created_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, pageSize, offset)

    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) }
  })

  ipcMain.handle('email:get', (_e, nvrId: number) => {
    return db.prepare('SELECT * FROM email_settings WHERE nvr_id = ?').get(nvrId)
  })

  ipcMain.handle('email:save', (_e, data) => {
    const existing = db.prepare('SELECT id FROM email_settings WHERE nvr_id = ?').get(data.nvrId) as any
    const recipients = JSON.stringify(data.recipients || [])

    if (existing) {
      db.prepare(
        `UPDATE email_settings SET smtp_server=?, smtp_port=?, username=?, password=?,
         sender_name=?, recipients=?, alert_trigger_minutes=?, quiet_hours_enabled=?,
         quiet_hours_start=?, quiet_hours_end=?, enabled=? WHERE nvr_id=?`
      ).run(
        data.smtpServer, data.smtpPort, data.username, data.password,
        data.senderName, recipients, data.alertTriggerMinutes, data.quietHoursEnabled ? 1 : 0,
        data.quietHoursStart, data.quietHoursEnd, data.enabled ? 1 : 0, data.nvrId
      )
    } else {
      db.prepare(
        `INSERT INTO email_settings (nvr_id, smtp_server, smtp_port, username, password,
         sender_name, recipients, alert_trigger_minutes, quiet_hours_enabled,
         quiet_hours_start, quiet_hours_end, enabled)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        data.nvrId, data.smtpServer, data.smtpPort, data.username, data.password,
        data.senderName, recipients, data.alertTriggerMinutes, data.quietHoursEnabled ? 1 : 0,
        data.quietHoursStart, data.quietHoursEnd, data.enabled ? 1 : 0
      )
    }
  })

  ipcMain.handle('email:test', async (_e, data) => {
    await testEmailConfig(
      {
        smtpServer: data.smtpServer,
        smtpPort: data.smtpPort,
        username: data.username,
        password: data.password,
        senderName: data.senderName
      },
      data.recipient
    )
  })

  ipcMain.handle('settings:get', (_e, key: string) => {
    const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key) as any
    return row ? row.value : null
  })

  ipcMain.handle('settings:set', (_e, key: string, value: string) => {
    db.prepare('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)').run(key, value)
  })

  ipcMain.handle('settings:getAll', () => {
    const rows = db.prepare('SELECT key, value FROM app_settings').all() as any[]
    const settings: Record<string, string> = {}
    for (const row of rows) {
      settings[row.key] = row.value
    }
    return settings
  })

  ipcMain.handle('alerts:clear-old', (_e, days: number) => {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - days)
    const result = db.prepare('DELETE FROM alert_logs WHERE created_at < ?').run(cutoff.toISOString())
    return result.changes
  })

  ipcMain.handle('reports:uptime-data', (_e, { nvrId, days }) => {
    days = days || 7
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - days)
    const cutoffStr = cutoff.toISOString()

    const logs = db
      .prepare(
        `SELECT al.*, c.name as camera_name, c.nvr_id, n.name as nvr_name
         FROM alert_logs al
         JOIN cameras c ON al.camera_id = c.id
         JOIN nvrs n ON c.nvr_id = n.id
         WHERE al.event_type IN ('went_offline', 'came_online')
         AND al.created_at >= ?
         ${nvrId ? 'AND c.nvr_id = ?' : ''}
         ORDER BY al.created_at`
      )
      .all(...(nvrId ? [cutoffStr, nvrId] : [cutoffStr]))

    return logs
  })

  ipcMain.handle('reports:by-camera', () => {
    const cameras = db
      .prepare(
        `SELECT c.*, n.name as nvr_name, n.location,
         (SELECT COUNT(*) FROM alert_logs WHERE camera_id = c.id AND event_type = 'went_offline') as offline_count
         FROM cameras c
         JOIN nvrs n ON c.nvr_id = n.id
         ORDER BY offline_count DESC`
      )
      .all()
    return cameras
  })

  ipcMain.handle('poll:now', () => {
    pollAllCameras()
  })
}
