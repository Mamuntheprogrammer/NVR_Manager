import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Search, Download } from 'lucide-react'
import toast from 'react-hot-toast'
import PageTransition from '../components/PageTransition'
import StatusDot from '../components/StatusDot'
import { fetchCameras } from '../api'

interface CameraManagementProps {
  _navigate: (page: string, props?: any) => void
}

export default function CameraManagement({ _navigate: _nav }: CameraManagementProps) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [nvrFilter, setNvrFilter] = useState<string>('all')
  const [selected, setSelected] = useState<Set<number>>(new Set())

  const camerasQuery = useQuery({
    queryKey: ['cameras'],
    queryFn: () => fetchCameras(),
    refetchInterval: 15000
  })
  const nvrsQuery = useQuery({ queryKey: ['nvrs'], queryFn: () => window.api.nvr.list() })

  const cameras = camerasQuery.data || []
  const nvrs = nvrsQuery.data || []

  const filteredCameras = useMemo(() => {
    return cameras.filter((cam) => {
      const matchesSearch = cam.name.toLowerCase().includes(search.toLowerCase()) ||
        cam.ip_address.toLowerCase().includes(search.toLowerCase()) ||
        (cam.nvr_name || '').toLowerCase().includes(search.toLowerCase())
      const matchesStatus = statusFilter === 'all' || cam.status === statusFilter
      const matchesNvr = nvrFilter === 'all' || cam.nvr_id.toString() === nvrFilter
      return matchesSearch && matchesStatus && matchesNvr
    })
  }, [cameras, search, statusFilter, nvrFilter])

  const toggleSelect = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selected.size === filteredCameras.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(filteredCameras.map((c) => c.id)))
    }
  }

  const exportCsv = () => {
    const rows = filteredCameras.map((cam) => ({
      Name: cam.name,
      IP: cam.ip_address,
      NVR: cam.nvr_name || '',
      Location: '',
      Status: cam.status,
      'Last Online': cam.last_seen ? new Date(cam.last_seen).toLocaleString() : '',
      'Uptime %': cam.uptime_percent?.toFixed(1) || ''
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
    a.download = 'cameras.csv'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('CSV exported')
  }

  return (
    <PageTransition>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-white">Camera Management</h1>
          <div className="flex items-center gap-3">
            {selected.size > 0 && (
              <button
                onClick={exportCsv}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-nvr-600 hover:bg-nvr-700 text-white rounded-lg transition-colors"
              >
                <Download size={15} /> Export ({selected.size})
              </button>
            )}
          </div>
        </div>

        <div className="bg-[#1a1b2e] border border-[#2a2d50] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#2a2d50] flex items-center gap-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500"
                placeholder="Search cameras..."
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
            >
              <option value="all">All Status</option>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
              <option value="checking">Checking</option>
              <option value="unknown">Unknown</option>
            </select>
            <select
              value={nvrFilter}
              onChange={(e) => setNvrFilter(e.target.value)}
              className="px-3 py-2 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
            >
              <option value="all">All NVRs</option>
              {nvrs.map((nvr: any) => (
                <option key={nvr.id} value={nvr.id}>{nvr.name}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#14152a] text-gray-400 text-xs uppercase tracking-wider">
                  <th className="p-3 text-left w-10">
                    <input
                      type="checkbox"
                      checked={selected.size === filteredCameras.length && filteredCameras.length > 0}
                      onChange={toggleSelectAll}
                      className="rounded border-gray-600"
                    />
                  </th>
                  <th className="p-3 text-left">Camera</th>
                  <th className="p-3 text-left">IP Address</th>
                  <th className="p-3 text-left">NVR</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Latency</th>
                  <th className="p-3 text-left">Last Online</th>
                  <th className="p-3 text-left">Uptime %</th>
                </tr>
              </thead>
              <tbody>
                {filteredCameras.map((cam, i) => (
                  <motion.tr
                    key={cam.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className={`border-t border-[#2a2d50] hover:bg-[#1e1f38] transition-colors ${
                      cam.status === 'offline' ? 'bg-red-900/5' : ''
                    }`}
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selected.has(cam.id)}
                        onChange={() => toggleSelect(cam.id)}
                        className="rounded border-gray-600"
                      />
                    </td>
                    <td className="p-3">
                      <span className="text-gray-200 font-medium">{cam.name}</span>
                    </td>
                    <td className="p-3 text-gray-400">{cam.ip_address}</td>
                    <td className="p-3 text-gray-400">{cam.nvr_name || '-'}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <StatusDot status={cam.status} size="sm" />
                        <span className={`capitalize ${
                          cam.status === 'online' ? 'text-green-400' :
                          cam.status === 'offline' ? 'text-red-400' :
                          cam.status === 'checking' ? 'text-yellow-400' : 'text-gray-400'
                        }`}>{cam.status}</span>
                      </div>
                    </td>
                    <td className="p-3 text-gray-400">
                      {cam.ping_latency ? `${cam.ping_latency.toFixed(0)}ms` : '-'}
                    </td>
                    <td className="p-3 text-gray-400">
                      {cam.last_seen ? new Date(cam.last_seen).toLocaleString() : 'Never'}
                    </td>
                    <td className="p-3 text-gray-400">{cam.uptime_percent?.toFixed(1)}%</td>
                  </motion.tr>
                ))}
                {filteredCameras.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-500">No cameras found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3 border-t border-[#2a2d50] text-xs text-gray-500">
            Showing {filteredCameras.length} of {cameras.length} cameras
          </div>
        </div>
      </div>
    </PageTransition>
  )
}
