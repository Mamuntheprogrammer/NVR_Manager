import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, Monitor, Settings, Trash2, Mail } from 'lucide-react'
import { useState } from 'react'
import type { Nvr, Camera } from '../types'
import StatusDot from './StatusDot'
import { deleteNvr } from '../api'
import toast from 'react-hot-toast'

interface NvrCardProps {
  nvr: Nvr
  cameras: Camera[]
  onNavigate: (page: string, props?: any) => void
  onRefresh: () => void
}

export default function NvrCard({ nvr, cameras, onNavigate, onRefresh }: NvrCardProps) {
  const [expanded, setExpanded] = useState(false)
  const nvrCameras = cameras.filter((c) => c.nvr_id === nvr.id)
  const onlineCount = nvrCameras.filter((c) => c.status === 'online').length
  const offlineCount = nvrCameras.filter((c) => c.status === 'offline').length

  const handleDelete = async () => {
    if (!confirm(`Delete NVR "${nvr.name}" and all its cameras?`)) return
    try {
      await deleteNvr(nvr.id)
      toast.success('NVR deleted')
      onRefresh()
    } catch {
      toast.error('Failed to delete NVR')
    }
  }

  return (
    <motion.div
      layout
      className="bg-[#1a1b2e] border border-[#2a2d50] rounded-xl overflow-hidden"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div
        className="p-4 flex items-center justify-between cursor-pointer hover:bg-[#1e1f38] transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${nvr.enabled ? 'bg-green-500' : 'bg-gray-500'}`} />
          <div>
            <h3 className="font-semibold text-sm text-white">{nvr.name}</h3>
            <p className="text-xs text-gray-400">{nvr.ip_address}:{nvr.port}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-gray-400">{cameras.length} cameras</span>
          <span className="text-xs text-green-400">{onlineCount} online</span>
          {offlineCount > 0 && <span className="text-xs text-red-400">{offlineCount} offline</span>}
          <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronDown size={16} className="text-gray-400" />
          </motion.div>
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="border-t border-[#2a2d50]"
          >
            <div className="p-4 space-y-2">
              {nvrCameras.map((cam) => (
                <div
                  key={cam.id}
                  className={`flex items-center justify-between p-2.5 rounded-lg ${
                    cam.status === 'offline' ? 'bg-red-900/10 animate-pulse-border' : 'bg-[#232540]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <StatusDot status={cam.status} />
                    <div>
                      <p className="text-sm text-gray-200">{cam.name}</p>
                      <p className="text-xs text-gray-500">{cam.ip_address}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-400">
                    {cam.ping_latency && <span>{cam.ping_latency.toFixed(0)}ms</span>}
                    {cam.last_seen && <span>{new Date(cam.last_seen).toLocaleTimeString()}</span>}
                    <span className={cam.status === 'online' ? 'text-green-400' : 'text-red-400'}>
                      {cam.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 p-3 border-t border-[#2a2d50] bg-[#14152a]">
              <button
                onClick={() => onNavigate('nvr-detail', { nvrId: nvr.id })}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-nvr-400 hover:text-nvr-300 transition-colors"
              >
                <Monitor size={14} /> View Details
              </button>
              <button
                onClick={() => onNavigate('nvr-form', { nvrId: nvr.id })}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-400 hover:text-gray-200 transition-colors"
              >
                <Settings size={14} /> Edit
              </button>
              <button
                onClick={() => onNavigate('email-settings', { nvrId: nvr.id })}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-400 hover:text-gray-200 transition-colors"
              >
                <Mail size={14} /> Email
              </button>
              <button
                onClick={handleDelete}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-400 hover:text-red-300 transition-colors ml-auto"
              >
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
