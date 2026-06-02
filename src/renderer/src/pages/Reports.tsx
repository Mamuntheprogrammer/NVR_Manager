import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  BarChart3, Download, TrendingDown, Calendar
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Legend
} from 'recharts'
import toast from 'react-hot-toast'
import PageTransition from '../components/PageTransition'
import Skeleton from '../components/Skeleton'
import { fetchUptimeData, fetchCamerasByReliability } from '../api'

interface ReportsProps {
  _navigate: (page: string, props?: any) => void
}

export default function Reports({ _navigate: _nav }: ReportsProps) {
  const [days, setDays] = useState(7)
  const [selectedNvr, setSelectedNvr] = useState<number | undefined>()

  const nvrsQuery = useQuery({ queryKey: ['nvrs'], queryFn: () => window.api.nvr.list() })

  const uptimeQuery = useQuery({
    queryKey: ['uptime', selectedNvr, days],
    queryFn: () => fetchUptimeData({ nvrId: selectedNvr, days })
  })

  const reliabilityQuery = useQuery({
    queryKey: ['reliability'],
    queryFn: () => fetchCamerasByReliability()
  })

  const uptimeData = uptimeQuery.data || []
  const reliabilityData = reliabilityQuery.data || []

  const chartData = processUptimeData(uptimeData, days)

  function processUptimeData(raw: any[], periodDays: number) {
    const dayMap: Record<string, { online: number; offline: number; date: string }> = {}
    for (let i = periodDays - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toISOString().split('T')[0]
      dayMap[key] = { date: key, online: 0, offline: 0 }
    }

    for (const event of raw) {
      const key = new Date(event.created_at).toISOString().split('T')[0]
      if (dayMap[key]) {
        if (event.event_type === 'went_offline') dayMap[key].offline++
        if (event.event_type === 'came_online') dayMap[key].online++
      }
    }

    return Object.values(dayMap)
  }

  const worstCameras = [...reliabilityData]
    .sort((a: any, b: any) => (b.offline_count || 0) - (a.offline_count || 0))
    .slice(0, 5)

  const exportCsv = () => {
    const rows = chartData.map((d) => ({
      Date: d.date,
      'Online Events': d.online,
      'Offline Events': d.offline
    }))

    const headers = Object.keys(rows[0] || {})
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => `"${(r as any)[h]}"`).join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `uptime-report-${days}d.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('CSV exported')
  }

  return (
    <PageTransition>
      <div className="max-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-white">Reports</h1>
          <div className="flex items-center gap-3">
            <select
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value))}
              className="px-3 py-2 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
            >
              <option value={7}>Last 7 Days</option>
              <option value={30}>Last 30 Days</option>
            </select>
            <select
              value={selectedNvr || ''}
              onChange={(e) => setSelectedNvr(e.target.value ? parseInt(e.target.value) : undefined)}
              className="px-3 py-2 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
            >
              <option value="">All NVRs</option>
              {(nvrsQuery.data || []).map((nvr: any) => (
                <option key={nvr.id} value={nvr.id}>{nvr.name}</option>
              ))}
            </select>
            <button
              onClick={exportCsv}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-nvr-600 hover:bg-nvr-700 text-white rounded-lg transition-colors"
            >
              <Download size={15} /> Export CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <motion.div
            className="bg-[#1a1b2e] border border-[#2a2d50] rounded-xl p-5 col-span-2"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 size={16} className="text-nvr-400" />
              <h2 className="text-base font-semibold text-gray-200">Uptime / Downtime Events</h2>
            </div>
            {uptimeQuery.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2d50" />
                  <XAxis dataKey="date" stroke="#6b7280" fontSize={11} />
                  <YAxis stroke="#6b7280" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      background: '#1a1b2e',
                      border: '1px solid #363a60',
                      borderRadius: '8px',
                      color: '#e0e0e0'
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="online"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={false}
                    name="Came Online"
                  />
                  <Line
                    type="monotone"
                    dataKey="offline"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={false}
                    name="Went Offline"
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </motion.div>

          <motion.div
            className="bg-[#1a1b2e] border border-[#2a2d50] rounded-xl p-5"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <TrendingDown size={16} className="text-red-400" />
              <h2 className="text-base font-semibold text-gray-200">Top 5 Unreliable Cameras</h2>
            </div>
            {reliabilityQuery.isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : worstCameras.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={worstCameras} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2d50" />
                  <XAxis type="number" stroke="#6b7280" fontSize={11} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke="#6b7280"
                    fontSize={10}
                    width={100}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#1a1b2e',
                      border: '1px solid #363a60',
                      borderRadius: '8px',
                      color: '#e0e0e0'
                    }}
                  />
                  <Bar dataKey="offline_count" fill="#ef4444" name="Offline Events" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-gray-500 text-sm">No data available</div>
            )}
          </motion.div>

          <motion.div
            className="bg-[#1a1b2e] border border-[#2a2d50] rounded-xl p-5"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <Calendar size={16} className="text-nvr-400" />
              <h2 className="text-base font-semibold text-gray-200">Cameras by NVR</h2>
            </div>
            <div className="space-y-2">
              {nvrsQuery.data && (nvrsQuery.data as any[]).map((nvr: any) => (
                <div key={nvr.id} className="flex items-center justify-between py-2 border-b border-[#2a2d50] last:border-0">
                  <span className="text-sm text-gray-300">{nvr.name}</span>
                  <span className="text-sm text-gray-500">{nvr.location || '-'}</span>
                </div>
              ))}
              {(!nvrsQuery.data || (nvrsQuery.data as any[]).length === 0) && (
                <p className="text-gray-500 text-sm text-center py-4">No NVRs configured</p>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </PageTransition>
  )
}
