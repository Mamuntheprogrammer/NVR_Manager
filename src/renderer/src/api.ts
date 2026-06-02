import type { Nvr, Camera, AlertLog, EmailSettings, NvrStats, PaginatedResult } from './types'

export const api = window.api

export async function fetchNvrs(): Promise<Nvr[]> {
  return api.nvr.list()
}

export async function fetchNvr(id: number): Promise<Nvr> {
  return api.nvr.get(id)
}

export async function createNvr(data: Partial<Nvr> & { name: string; ip_address: string }): Promise<number> {
  return api.nvr.create({
    name: data.name,
    ipAddress: data.ip_address,
    port: data.port || 80,
    username: data.username || '',
    password: data.password || '',
    location: data.location || '',
    pollingInterval: data.polling_interval || 60,
    notes: data.notes || '',
    enabled: data.enabled ?? 1
  })
}

export async function updateNvr(id: number, data: Partial<Nvr>): Promise<void> {
  return api.nvr.update(id, {
    name: data.name,
    ipAddress: data.ip_address,
    port: data.port,
    username: data.username,
    password: data.password,
    location: data.location,
    pollingInterval: data.polling_interval,
    notes: data.notes,
    enabled: data.enabled
  })
}

export async function deleteNvr(id: number): Promise<void> {
  return api.nvr.delete(id)
}

export async function fetchCameras(nvrId?: number): Promise<Camera[]> {
  return api.camera.list(nvrId)
}

export async function fetchStats(): Promise<NvrStats> {
  return api.nvr.stats()
}

export async function saveEmailSettings(data: Partial<EmailSettings> & { nvr_id: number }): Promise<void> {
  return api.email.save(data)
}

export async function fetchEmailSettings(nvrId: number): Promise<EmailSettings | null> {
  return api.email.get(nvrId)
}

export async function testEmail(data: {
  smtpServer: string
  smtpPort: number
  username: string
  password: string
  senderName: string
  recipient: string
}): Promise<void> {
  return api.email.test(data)
}

export async function fetchAlertLogs(params: {
  nvrId?: number
  eventType?: string
  startDate?: string
  endDate?: string
  page?: number
  pageSize?: number
}): Promise<PaginatedResult<AlertLog>> {
  return api.alert.list(params)
}

export async function clearOldAlerts(days: number): Promise<number> {
  return api.alert.clearOld(days)
}

export async function fetchSettings(): Promise<Record<string, string>> {
  return api.settings.getAll()
}

export async function getSetting(key: string): Promise<string | null> {
  return api.settings.get(key)
}

export async function setSetting(key: string, value: string): Promise<void> {
  return api.settings.set(key, value)
}

export async function fetchUptimeData(params: { nvrId?: number; days?: number }): Promise<any[]> {
  return api.reports.uptimeData(params)
}

export async function fetchCamerasByReliability(): Promise<any[]> {
  return api.reports.byCamera()
}

export async function triggerPollNow(): Promise<void> {
  return api.poll.now()
}
