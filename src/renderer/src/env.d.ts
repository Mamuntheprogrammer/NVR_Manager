/// <reference types="vite/client" />

interface Window {
  electron: import('../../preload/index').ElectronAPI
  api: import('../../preload/index').AppApi
}
