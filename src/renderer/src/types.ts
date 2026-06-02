export interface Nvr {
  id: number
  name: string
  ip_address: string
  port: number
  username: string | null
  password: string | null
  location: string | null
  polling_interval: number
  notes: string | null
  enabled: number
  created_at: string
  updated_at: string
}

export interface Camera {
  id: number
  nvr_id: number
  name: string
  ip_address: string
  port: number
  status: 'online' | 'offline' | 'checking' | 'unknown'
  last_seen: string | null
  ping_latency: number | null
  uptime_percent: number
  consecutive_failures: number
  created_at: string
  nvr_name?: string
}

export interface AlertLog {
  id: number
  nvr_id: number | null
  camera_id: number | null
  event_type: 'went_offline' | 'came_online' | 'email_sent' | 'email_failed'
  message: string
  details: string | null
  created_at: string
  nvr_name?: string
  camera_name?: string
}

export interface EmailSettings {
  id?: number
  nvr_id: number
  smtp_server: string
  smtp_port: number
  username: string
  password: string
  sender_name: string
  recipients: string[]
  alert_trigger_minutes: number
  quiet_hours_enabled: boolean
  quiet_hours_start: string
  quiet_hours_end: string
  enabled: boolean
}

export interface AppSettings {
  theme: string
  launch_on_startup: string
  minimize_to_tray: string
  global_polling_interval: string
  data_retention_days: string
}

export interface NvrStats {
  totalNvrs: number
  totalCameras: number
  onlineCameras: number
  offlineCameras: number
}

export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
