import { BrowserWindow } from 'electron'
import { getDatabase } from './database'
import { sendEmailAlert } from './mailer'
import net from 'net'

interface PollingTarget {
  id: number
  nvrId: number
  name: string
  ipAddress: string
  port: number
  nvrName: string
  emailEnabled: boolean
  alertTriggerMinutes: number
  quietHoursEnabled: boolean
  quietHoursStart: string
  quietHoursEnd: string
  recipients: string[]
  smtpServer: string
  smtpPort: number
  smtpUsername: string
  smtpPassword: string
  senderName: string
}

let pollingIntervals: Map<number, NodeJS.Timeout> = new Map()
let isPolling = false

function isInQuietHours(start: string, end: string): boolean {
  const now = new Date()
  const minutes = now.getHours() * 60 + now.getMinutes()
  const [startH, startM] = start.split(':').map(Number)
  const [endH, endM] = end.split(':').map(Number)
  const startMinutes = startH * 60 + startM
  const endMinutes = endH * 60 + endM

  if (startMinutes <= endMinutes) {
    return minutes >= startMinutes && minutes <= endMinutes
  }
  return minutes >= startMinutes || minutes <= endMinutes
}

function checkPort(ip: string, port: number, timeout = 3000): Promise<{ alive: boolean; latency: number }> {
  return new Promise((resolve) => {
    const start = Date.now()
    const socket = new net.Socket()
    socket.setTimeout(timeout)

    socket.on('connect', () => {
      const latency = Date.now() - start
      socket.destroy()
      resolve({ alive: true, latency })
    })

    socket.on('timeout', () => {
      socket.destroy()
      resolve({ alive: false, latency: timeout })
    })

    socket.on('error', () => {
      socket.destroy()
      resolve({ alive: false, latency: timeout })
    })

    socket.connect(port, ip)
  })
}

function logAlert(
  nvrId: number | null,
  cameraId: number | null,
  eventType: string,
  message: string,
  details?: string
): void {
  const db = getDatabase()
  db.prepare(
    `INSERT INTO alert_logs (nvr_id, camera_id, event_type, message, details) VALUES (?, ?, ?, ?, ?)`
  ).run(nvrId, cameraId, eventType, message, details || null)
}

async function pollCamera(camera: PollingTarget): Promise<void> {
  const db = getDatabase()
  const result = await checkPort(camera.ipAddress, camera.port)

  const camRow = db.prepare('SELECT * FROM cameras WHERE id = ?').get(camera.id) as any
  if (!camRow) return

  const wasOffline = camRow.status === 'offline'
  const now = new Date().toISOString()

  if (result.alive) {
    const consecutiveFailures = 0
    const newStatus = 'online'

    if (wasOffline) {
      logAlert(camera.nvrId, camera.id, 'came_online', `${camera.name} (${camera.ipAddress}) is back online`)
    }

    db.prepare(
      `UPDATE cameras SET status = ?, last_seen = ?, ping_latency = ?, consecutive_failures = ? WHERE id = ?`
    ).run(newStatus, now, result.latency, consecutiveFailures, camera.id)

    sendStatusToRenderer({ id: camera.id, status: newStatus, latency: result.latency, lastSeen: now })
  } else {
    const consecutiveFailures = (camRow.consecutive_failures || 0) + 1
    const isNowOffline = consecutiveFailures >= 3

    if (isNowOffline && !wasOffline) {
      logAlert(
        camera.nvrId,
        camera.id,
        'went_offline',
        `${camera.name} (${camera.ipAddress}) went offline after ${consecutiveFailures} failed attempts`
      )

      if (camera.emailEnabled) {
        const recipients = camera.recipients
        if (recipients.length > 0) {
          const inQuietHours = camera.quietHoursEnabled && isInQuietHours(camera.quietHoursStart, camera.quietHoursEnd)
          if (!inQuietHours) {
            sendEmailAlert(
              {
                smtpServer: camera.smtpServer,
                smtpPort: camera.smtpPort,
                username: camera.smtpUsername,
                password: camera.smtpPassword,
                senderName: camera.senderName
              },
              recipients,
              `Camera Offline Alert: ${camera.name}`,
              `Camera ${camera.name} (${camera.ipAddress}) on NVR ${camera.nvrName} went offline.\n\nTime: ${new Date().toLocaleString()}`
            )
              .then(() => {
                logAlert(camera.nvrId, camera.id, 'email_sent', `Alert email sent for ${camera.name}`)
              })
              .catch((err) => {
                logAlert(
                  camera.nvrId,
                  camera.id,
                  'email_failed',
                  `Failed to send alert email for ${camera.name}: ${err.message}`
                )
              })
          }
        }
      }
    }

    db.prepare(
      `UPDATE cameras SET status = ?, consecutive_failures = ? WHERE id = ?`
    ).run(isNowOffline ? 'offline' : 'checking', consecutiveFailures, camera.id)

    sendStatusToRenderer({
      id: camera.id,
      status: isNowOffline ? 'offline' : 'checking',
      latency: null,
      lastSeen: camRow.last_seen
    })
  }

  updateUptimePercentages()
}

function updateUptimePercentages(): void {
  const db = getDatabase()
  const cameras = db.prepare('SELECT id, status FROM cameras').all() as any[]

  const totalCameras = cameras.length
  if (totalCameras === 0) return

  const onlineCount = cameras.filter((c) => c.status === 'online').length
  const percent = Math.round((onlineCount / totalCameras) * 100)

  for (const cam of cameras) {
    db.prepare('UPDATE cameras SET uptime_percent = ? WHERE id = ?').run(percent, cam.id)
  }
}

function sendStatusToRenderer(data: {
  id: number
  status: string
  latency: number | null
  lastSeen: string | null
}): void {
  const windows = BrowserWindow.getAllWindows()
  for (const win of windows) {
    win.webContents.send('camera:status-update', data)
  }
}

export async function pollAllCameras(): Promise<void> {
  const db = getDatabase()

  const rows = db
    .prepare(
      `SELECT c.id, c.nvr_id as nvrId, c.name, c.ip_address as ipAddress, c.port,
              n.name as nvrName, n.enabled as nvrEnabled,
              es.enabled as emailEnabled, es.alert_trigger_minutes as alertTriggerMinutes,
              es.quiet_hours_enabled as quietHoursEnabled,
              es.quiet_hours_start as quietHoursStart, es.quiet_hours_end as quietHoursEnd,
              es.recipients, es.smtp_server as smtpServer, es.smtp_port as smtpPort,
              es.username as smtpUsername, es.password as smtpPassword, es.sender_name as senderName
       FROM cameras c
       JOIN nvrs n ON c.nvr_id = n.id
       LEFT JOIN email_settings es ON es.nvr_id = n.id
       WHERE n.enabled = 1`
    )
    .all() as any[]

  for (const row of rows) {
    const target: PollingTarget = {
      ...row,
      recipients: row.recipients ? JSON.parse(row.recipients) : [],
      emailEnabled: row.emailEnabled === 1,
      quietHoursEnabled: row.quietHoursEnabled === 1,
      alertTriggerMinutes: row.alertTriggerMinutes || 5
    }
    pollCamera(target)
  }
}

export function startPolling(_browserWindow: BrowserWindow): void {
  if (isPolling) return
  isPolling = true

  const db = getDatabase()
  const nvrs = db.prepare('SELECT id, polling_interval FROM nvrs WHERE enabled = 1').all() as any[]

  for (const nvr of nvrs) {
    const interval = (nvr.polling_interval || 60) * 1000
    const timer = setInterval(() => pollAllCameras(), interval)
    pollingIntervals.set(nvr.id, timer)
  }

  pollAllCameras()
}

export function stopPolling(): void {
  for (const [, timer] of pollingIntervals) {
    clearInterval(timer)
  }
  pollingIntervals.clear()
  isPolling = false
}

export function restartPolling(_browserWindow: BrowserWindow): void {
  stopPolling()
  startPolling(_browserWindow)
}
