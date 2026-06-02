import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Sun, Moon, Monitor, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import PageTransition from '../components/PageTransition'
import { fetchSettings, setSetting, clearOldAlerts } from '../api'

interface SettingsProps {
  _navigate: (page: string, props?: any) => void
  setTheme: (theme: 'dark' | 'light') => void
  theme: 'dark' | 'light'
}

export default function Settings({ _navigate: _nav, setTheme, theme }: SettingsProps) {
  const [settings, setSettings] = useState<Record<string, string>>({})
  useEffect(() => {
    fetchSettings().then((s) => {
      setSettings(s)
    })
  }, [])

  const update = async (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
    await setSetting(key, value)

    if (key === 'theme') {
      setTheme(value as 'dark' | 'light')
    }
  }

  const handleClearLogs = async () => {
    const days = parseInt(settings.data_retention_days || '90')
    try {
      const count = await clearOldAlerts(days)
      toast.success(`Cleared ${count} old log entries`)
    } catch {
      toast.error('Failed to clear logs')
    }
  }

  return (
    <PageTransition>
      <div className="max-w-2xl mx-auto">
        <h1 className="text-xl font-bold text-white mb-6">Settings</h1>

        <motion.div
          className="bg-[#1a1b2e] border border-[#2a2d50] rounded-xl p-6 space-y-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <h2 className="text-sm font-semibold text-gray-200 mb-3 flex items-center gap-2">
              {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
              Appearance
            </h2>
            <div className="flex gap-3">
              <button
                onClick={() => update('theme', 'dark')}
                className={`flex items-center gap-2 px-4 py-3 rounded-lg border text-sm transition-all ${
                  theme === 'dark'
                    ? 'bg-nvr-600/20 border-nvr-500/30 text-nvr-400'
                    : 'bg-[#232540] border-[#363a60] text-gray-400 hover:text-gray-200'
                }`}
              >
                <Moon size={15} /> Dark
              </button>
              <button
                onClick={() => update('theme', 'light')}
                className={`flex items-center gap-2 px-4 py-3 rounded-lg border text-sm transition-all ${
                  theme === 'light'
                    ? 'bg-nvr-600/20 border-nvr-500/30 text-nvr-400'
                    : 'bg-[#232540] border-[#363a60] text-gray-400 hover:text-gray-200'
                }`}
              >
                <Sun size={15} /> Light
              </button>
            </div>
          </div>

          <div className="border-t border-[#2a2d50] pt-5">
            <h2 className="text-sm font-semibold text-gray-200 mb-3 flex items-center gap-2">
              <Monitor size={16} /> Startup Behavior
            </h2>
            <div className="space-y-4">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm text-gray-300">Launch on Windows startup</span>
                <div
                  className={`w-10 h-5 rounded-full transition-colors relative ${settings.launch_on_startup === 'true' ? 'bg-green-500' : 'bg-gray-600'}`}
                  onClick={() => update('launch_on_startup', settings.launch_on_startup === 'true' ? 'false' : 'true')}
                >
                  <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all ${settings.launch_on_startup === 'true' ? 'left-5' : 'left-0.5'}`} />
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm text-gray-300">Start minimized to tray</span>
                <div
                  className={`w-10 h-5 rounded-full transition-colors relative ${settings.minimize_to_tray === 'true' ? 'bg-green-500' : 'bg-gray-600'}`}
                  onClick={() => update('minimize_to_tray', settings.minimize_to_tray === 'true' ? 'false' : 'true')}
                >
                  <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all ${settings.minimize_to_tray === 'true' ? 'left-5' : 'left-0.5'}`} />
                </div>
              </label>
            </div>
          </div>

          <div className="border-t border-[#2a2d50] pt-5">
            <h2 className="text-sm font-semibold text-gray-200 mb-3">Global Defaults</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1.5">Default Polling Interval (seconds)</label>
                <select
                  value={settings.global_polling_interval || '60'}
                  onChange={(e) => update('global_polling_interval', e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
                >
                  <option value="30">30 seconds</option>
                  <option value="60">1 minute</option>
                  <option value="300">5 minutes</option>
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-[#2a2d50] pt-5">
            <h2 className="text-sm font-semibold text-gray-200 mb-3">Data Retention</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-gray-400 mb-1.5">Clear logs older than (days)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={settings.data_retention_days || '90'}
                    onChange={(e) => update('data_retention_days', e.target.value)}
                    className="w-32 px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
                  />
                  <button
                    onClick={handleClearLogs}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg text-sm transition-colors"
                  >
                    <Trash2 size={15} /> Clear Old Logs
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </PageTransition>
  )
}
