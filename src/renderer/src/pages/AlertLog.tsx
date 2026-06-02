import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { AlertTriangle, CheckCircle, Mail, MailX, RefreshCw } from 'lucide-react'
import PageTransition from '../components/PageTransition'
import { fetchAlertLogs } from '../api'
import type { AlertLog } from '../types'

interface AlertLogProps {
  _navigate: (page: string, props?: any) => void
}

const eventIcons: Record<string, React.ReactNode> = {
  went_offline: <AlertTriangle size={14} className="text-red-400" />,
  came_online: <CheckCircle size={14} className="text-green-400" />,
  email_sent: <Mail size={14} className="text-blue-400" />,
  email_failed: <MailX size={14} className="text-orange-400" />
}

const eventColors: Record<string, string> = {
  went_offline: 'border-l-red-500/50 bg-red-500/5',
  came_online: 'border-l-green-500/50 bg-green-500/5',
  email_sent: 'border-l-blue-500/50 bg-blue-500/5',
  email_failed: 'border-l-orange-500/50 bg-orange-500/5'
}

export default function AlertLogPage({ _navigate: _nav }: AlertLogProps) {
  const [page, setPage] = useState(1)
  const [nvrFilter, setNvrFilter] = useState<number | undefined>()
  const [eventFilter, setEventFilter] = useState<string>('')
  const pageSize = 30

  const nvrsQuery = useQuery({ queryKey: ['nvrs'], queryFn: () => window.api.nvr.list() })

  const alertsQuery = useQuery({
    queryKey: ['alerts', page, nvrFilter, eventFilter],
    queryFn: () => fetchAlertLogs({ page, pageSize, nvrId: nvrFilter, eventType: eventFilter || undefined }),
    refetchInterval: 15000
  })

  const data = alertsQuery.data

  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-white">Alert Log</h1>
          <button
            onClick={() => alertsQuery.refetch()}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-[#232540] hover:bg-[#2c2f50] text-gray-300 rounded-lg transition-colors"
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        <div className="flex items-center gap-3 mb-4">
          <select
            value={nvrFilter || ''}
            onChange={(e) => { setNvrFilter(e.target.value ? parseInt(e.target.value) : undefined); setPage(1) }}
            className="px-3 py-2 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
          >
            <option value="">All NVRs</option>
            {(nvrsQuery.data || []).map((nvr: any) => (
              <option key={nvr.id} value={nvr.id}>{nvr.name}</option>
            ))}
          </select>
          <select
            value={eventFilter}
            onChange={(e) => { setEventFilter(e.target.value); setPage(1) }}
            className="px-3 py-2 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
          >
            <option value="">All Events</option>
            <option value="went_offline">Went Offline</option>
            <option value="came_online">Came Online</option>
            <option value="email_sent">Email Sent</option>
            <option value="email_failed">Email Failed</option>
          </select>
        </div>

        <div className="space-y-2">
          {alertsQuery.isLoading ? (
            <div className="bg-[#1a1b2e] border border-[#2a2d50] rounded-xl p-8 text-center text-gray-500">
              Loading...
            </div>
          ) : data && data.items.length > 0 ? (
            data.items.map((alert: AlertLog, i: number) => (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.02 }}
                className={`flex items-start gap-3 p-4 border border-[#2a2d50] border-l-4 rounded-lg ${eventColors[alert.event_type] || 'border-l-gray-500'}`}
              >
                <div className="mt-0.5">{eventIcons[alert.event_type]}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-200">{alert.message}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                    <span>{new Date(alert.created_at).toLocaleString()}</span>
                    {alert.nvr_name && <span>NVR: {alert.nvr_name}</span>}
                    {alert.camera_name && <span>Camera: {alert.camera_name}</span>}
                  </div>
                </div>
                <span className={`text-[10px] uppercase px-2 py-0.5 rounded font-medium ${
                  alert.event_type === 'went_offline' ? 'bg-red-500/10 text-red-400' :
                  alert.event_type === 'came_online' ? 'bg-green-500/10 text-green-400' :
                  alert.event_type === 'email_sent' ? 'bg-blue-500/10 text-blue-400' :
                  'bg-orange-500/10 text-orange-400'
                }`}>
                  {alert.event_type.replace('_', ' ')}
                </span>
              </motion.div>
            ))
          ) : (
            <div className="bg-[#1a1b2e] border border-[#2a2d50] rounded-xl p-8 text-center">
              <AlertTriangle size={32} className="mx-auto text-gray-600 mb-2" />
              <p className="text-gray-400 text-sm">No alerts found</p>
            </div>
          )}
        </div>

        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 text-sm bg-[#232540] hover:bg-[#2c2f50] disabled:opacity-30 text-gray-300 rounded-lg transition-colors"
            >
              Previous
            </button>
            <span className="text-sm text-gray-400 px-3">
              Page {data.page} of {data.totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              disabled={page >= data.totalPages}
              className="px-3 py-1.5 text-sm bg-[#232540] hover:bg-[#2c2f50] disabled:opacity-30 text-gray-300 rounded-lg transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </PageTransition>
  )
}
