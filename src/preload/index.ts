import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  nvr: {
    list: () => ipcRenderer.invoke('nvr:list'),
    get: (id: number) => ipcRenderer.invoke('nvr:get', id),
    create: (data: any) => ipcRenderer.invoke('nvr:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('nvr:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('nvr:delete', id),
    stats: () => ipcRenderer.invoke('nvr:stats')
  },
  camera: {
    list: (nvrId?: number) => ipcRenderer.invoke('camera:list', nvrId),
    update: (id: number, data: any) => ipcRenderer.invoke('camera:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('camera:delete', id),
    onStatusUpdate: (callback: (data: any) => void) => {
      const handler = (_e: any, data: any) => callback(data)
      ipcRenderer.on('camera:status-update', handler)
      return () => ipcRenderer.removeListener('camera:status-update', handler)
    }
  },
  alert: {
    list: (params: any) => ipcRenderer.invoke('alert:list', params),
    clearOld: (days: number) => ipcRenderer.invoke('alerts:clear-old', days)
  },
  email: {
    get: (nvrId: number) => ipcRenderer.invoke('email:get', nvrId),
    save: (data: any) => ipcRenderer.invoke('email:save', data),
    test: (data: any) => ipcRenderer.invoke('email:test', data)
  },
  settings: {
    get: (key: string) => ipcRenderer.invoke('settings:get', key),
    set: (key: string, value: string) => ipcRenderer.invoke('settings:set', key, value),
    getAll: () => ipcRenderer.invoke('settings:getAll')
  },
  reports: {
    uptimeData: (params: any) => ipcRenderer.invoke('reports:uptime-data', params),
    byCamera: () => ipcRenderer.invoke('reports:by-camera')
  },
  poll: {
    now: () => ipcRenderer.invoke('poll:now')
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  ;(window as any).electron = electronAPI
  ;(window as any).api = api
}
