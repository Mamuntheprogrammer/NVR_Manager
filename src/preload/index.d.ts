import { ElectronAPI } from '@electron-toolkit/preload'

interface NvrApi {
  list: () => Promise<any[]>
  get: (id: number) => Promise<any>
  create: (data: any) => Promise<number>
  update: (id: number, data: any) => Promise<void>
  delete: (id: number) => Promise<void>
  stats: () => Promise<{ totalNvrs: number; totalCameras: number; onlineCameras: number; offlineCameras: number }>
}

interface CameraApi {
  list: (nvrId?: number) => Promise<any[]>
  update: (id: number, data: any) => Promise<void>
  delete: (id: number) => Promise<void>
  onStatusUpdate: (callback: (data: any) => void) => () => void
}

interface AlertApi {
  list: (params: any) => Promise<{ items: any[]; total: number; page: number; pageSize: number; totalPages: number }>
  clearOld: (days: number) => Promise<number>
}

interface EmailApi {
  get: (nvrId: number) => Promise<any>
  save: (data: any) => Promise<void>
  test: (data: any) => Promise<void>
}

interface SettingsApi {
  get: (key: string) => Promise<string | null>
  set: (key: string, value: string) => Promise<void>
  getAll: () => Promise<Record<string, string>>
}

interface ReportsApi {
  uptimeData: (params: any) => Promise<any[]>
  byCamera: () => Promise<any[]>
}

interface PollApi {
  now: () => Promise<void>
}

interface AppApi {
  nvr: NvrApi
  camera: CameraApi
  alert: AlertApi
  email: EmailApi
  settings: SettingsApi
  reports: ReportsApi
  poll: PollApi
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: AppApi
  }
}
