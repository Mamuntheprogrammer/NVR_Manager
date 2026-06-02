import { motion } from 'framer-motion'
import type { Camera } from '../types'
import StatusDot from './StatusDot'

interface CameraCardProps {
  camera: Camera
  onEdit?: () => void
}

export default function CameraCard({ camera, onEdit }: CameraCardProps) {
  const isOffline = camera.status === 'offline'

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`bg-[#1a1b2e] border rounded-xl p-4 ${
        isOffline ? 'border-red-500/30 animate-pulse-border' : 'border-[#2a2d50]'
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <StatusDot status={camera.status} />
          <div>
            <h3 className="font-semibold text-sm text-white">{camera.name}</h3>
            <p className="text-xs text-gray-500">{camera.ip_address}</p>
          </div>
        </div>
        {camera.nvr_name && (
          <span className="text-[10px] px-2 py-1 rounded bg-[#232540] text-gray-400">
            {camera.nvr_name}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="bg-[#232540] rounded-lg p-2.5">
          <p className="text-gray-500 mb-0.5">Status</p>
          <p className={`font-medium capitalize ${
            camera.status === 'online' ? 'text-green-400' :
            camera.status === 'offline' ? 'text-red-400' :
            camera.status === 'checking' ? 'text-yellow-400' :
            'text-gray-400'
          }`}>{camera.status}</p>
        </div>
        <div className="bg-[#232540] rounded-lg p-2.5">
          <p className="text-gray-500 mb-0.5">Latency</p>
          <p className="font-medium text-gray-200">
            {camera.ping_latency ? `${camera.ping_latency.toFixed(0)}ms` : 'N/A'}
          </p>
        </div>
        <div className="bg-[#232540] rounded-lg p-2.5">
          <p className="text-gray-500 mb-0.5">Last Seen</p>
          <p className="font-medium text-gray-200">
            {camera.last_seen ? new Date(camera.last_seen).toLocaleString() : 'Never'}
          </p>
        </div>
        <div className="bg-[#232540] rounded-lg p-2.5">
          <p className="text-gray-500 mb-0.5">Uptime</p>
          <p className="font-medium text-gray-200">{camera.uptime_percent?.toFixed(1)}%</p>
        </div>
      </div>

      {onEdit && (
        <button
          onClick={onEdit}
          className="mt-3 w-full py-2 text-xs text-nvr-400 hover:text-nvr-300 bg-nvr-600/10 hover:bg-nvr-600/20 rounded-lg transition-colors"
        >
          Edit Camera
        </button>
      )}
    </motion.div>
  )
}
