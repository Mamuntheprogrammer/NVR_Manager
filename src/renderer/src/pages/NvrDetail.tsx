import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ArrowLeft, Plus } from 'lucide-react'
import PageTransition from '../components/PageTransition'
import CameraCard from '../components/CameraCard'
import Skeleton from '../components/Skeleton'
import StatusDot from '../components/StatusDot'
import { fetchNvr, fetchCameras } from '../api'

interface NvrDetailProps {
  navigate: (page: string, props?: any) => void
  nvrId: number
}

export default function NvrDetail({ navigate, nvrId }: NvrDetailProps) {
  const nvrQuery = useQuery({ queryKey: ['nvr', nvrId], queryFn: () => fetchNvr(nvrId) })
  const camerasQuery = useQuery({
    queryKey: ['cameras', nvrId],
    queryFn: () => fetchCameras(nvrId),
    refetchInterval: 15000
  })

  const nvr = nvrQuery.data
  const cameras = camerasQuery.data || []

  const onlineCount = cameras.filter((c) => c.status === 'online').length
  const offlineCount = cameras.filter((c) => c.status === 'offline').length
  const checkingCount = cameras.filter((c) => c.status === 'checking').length

  if (nvrQuery.isLoading) {
    return (
      <PageTransition>
        <div className="max-w-5xl mx-auto space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
          <div className="grid grid-cols-3 gap-4"><Skeleton className="h-48" count={3} /></div>
        </div>
      </PageTransition>
    )
  }

  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto">
        <button
          onClick={() => navigate('dashboard')}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200 mb-4 transition-colors"
        >
          <ArrowLeft size={15} /> Back to Dashboard
        </button>

        <div className="bg-[#1a1b2e] border border-[#2a2d50] rounded-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <StatusDot status={nvr?.enabled ? 'online' : 'offline'} size="lg" />
              <div>
                <h1 className="text-lg font-bold text-white">{nvr?.name}</h1>
                <p className="text-sm text-gray-400">{nvr?.ip_address}:{nvr?.port}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm">
              {nvr?.location && <span className="text-gray-400">{nvr.location}</span>}
              <span className="px-3 py-1 rounded-full bg-[#232540] text-gray-300">
                Poll: {nvr?.polling_interval}s
              </span>
            </div>
          </div>

          <div className="flex gap-4">
            {[
              { label: 'Total Cameras', value: cameras.length, color: 'text-gray-200' },
              { label: 'Online', value: onlineCount, color: 'text-green-400' },
              { label: 'Offline', value: offlineCount, color: 'text-red-400' },
              { label: 'Checking', value: checkingCount, color: 'text-yellow-400' }
            ].map((s) => (
              <div key={s.label} className="bg-[#232540] rounded-lg px-4 py-2.5">
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-200">Cameras</h2>
          <button
            onClick={() => navigate('nvr-form', { nvrId })}
            className="flex items-center gap-1.5 text-sm text-nvr-400 hover:text-nvr-300 transition-colors"
          >
            <Plus size={15} /> Edit NVR
          </button>
        </div>

        {camerasQuery.isLoading ? (
          <div className="grid grid-cols-3 gap-4"><Skeleton className="h-48" count={6} /></div>
        ) : (
          <motion.div
            className="grid grid-cols-3 gap-4"
            initial="hidden"
            animate="visible"
            variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.05 } } }}
          >
            {cameras.map((cam) => (
              <motion.div
                key={cam.id}
                variants={{ hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0 } }}
              >
                <CameraCard camera={cam} />
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </PageTransition>
  )
}
