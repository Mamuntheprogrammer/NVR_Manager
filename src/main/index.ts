import { app, shell, BrowserWindow, ipcMain, Tray, Menu, nativeImage, Notification } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { getDatabase, closeDatabase } from './database'
import { registerIpcHandlers } from './ipc'
import { startPolling, stopPolling, pollAllCameras } from './poller'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    icon: join(__dirname, '../../resources/icon.png'),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow!.show()
  })

  mainWindow.on('close', (event) => {
    const settings = getDatabase().prepare("SELECT value FROM app_settings WHERE key = 'minimize_to_tray'").get() as any
    if (settings && settings.value === 'true') {
      event.preventDefault()
      mainWindow!.hide()
    }
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  registerIpcHandlers(mainWindow)
  startPolling(mainWindow)

  ipcMain.on('camera:status-update', (_e, data) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('camera:status-update', data)
    }
  })
}

function createTray(): void {
  const trayIcon = nativeImage.createFromPath(join(__dirname, '../../resources/icon.png'))
  tray = new Tray(trayIcon.resize({ width: 16, height: 16 }))
  tray.setToolTip('NVR Manager Pro')

  updateTrayMenu()

  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show()
      mainWindow.focus()
    }
  })
}

function updateTrayMenu(): void {
  if (!tray) return

  const db = getDatabase()
  const offlineCount = (db.prepare("SELECT COUNT(*) as count FROM cameras WHERE status = 'offline'").get() as any).count

  const contextMenu = Menu.buildFromTemplate([
    {
      label: `Offline Cameras: ${offlineCount}`,
      enabled: false
    },
    { type: 'separator' },
    {
      label: 'Open NVR Manager Pro',
      click: () => {
        if (mainWindow) {
          mainWindow.show()
          mainWindow.focus()
        }
      }
    },
    {
      label: 'Poll All Now',
      click: () => pollAllCameras()
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        stopPolling()
        app.quit()
      }
    }
  ])

  tray.setContextMenu(contextMenu)
}

function showOfflineNotification(offlineCount: number): void {
  if (offlineCount > 0) {
    const notification = new Notification({
      title: 'NVR Manager Pro',
      body: `${offlineCount} camera(s) are offline.`,
      icon: join(__dirname, '../../resources/icon.png')
    })
    notification.show()
  }
}

setInterval(() => {
  updateTrayMenu()
  const db = getDatabase()
  const offlineCount = (db.prepare("SELECT COUNT(*) as count FROM cameras WHERE status = 'offline'").get() as any).count
  if (offlineCount > 0) {
    showOfflineNotification(offlineCount)
  }
}, 60000)

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.nvrmanager.pro')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  getDatabase()
  createWindow()
  createTray()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    stopPolling()
    app.quit()
  }
})

app.on('before-quit', () => {
  stopPolling()
  closeDatabase()
})
