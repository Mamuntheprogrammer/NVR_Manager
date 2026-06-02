import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Monitor, Camera, Wifi, WifiOff, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import PageTransition from '../components/PageTransition'
import AnimatedCounter from '../components/AnimatedCounter'
import Skeleton from '../components/Skeleton'
import NvrCard from '../components/NvrCard'
import { fetchStats, fetchNvrs, fetchCameras, triggerPollNow } from '../api'

interface DashboardProps {
  navigate: (page: string, props?: any) => void
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
}

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
}

export default function Dashboard({ navigate }: DashboardProps) {
  const statsQuery = useQuery({ queryKey: ['stats'], queryFn: fetchStats, refetchInterval: 30000 })
  const nvrsQuery = useQuery({ queryKey: ['nvrs'], queryFn: fetchNvrs, refetchInterval: 30000 })
  const camerasQuery = useQuery({ queryKey: ['cameras'], queryFn: () => fetchCameras(), refetchInterval: 30000 })

  const stats = statsQuery.data
  const nvrs = nvrsQuery.data || []
  const cameras = camerasQuery.data || []

  const handlePollNow = async () => {
    toast.success('Polling triggered')
    await triggerPollNow()
    statsQuery.refetch()
    nvrsQuery.refetch()
    camerasQuery.refetch()
  }

  return (
    <PageTransition>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-white">Dashboard</h1>
            <p className="text-sm text-gray-400 mt-0.5">NVR system overview</p>
          </div>
          <button
            onClick={handlePollNow}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-nvr-600 hover:bg-nvr-700 text-white rounded-lg transition-colors"
          >
            <RefreshCw size={15} />
            Poll Now
          </button>
        </div>

        <motion.div
          className="grid grid-cols-4 gap-4 mb-8"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {[
            { icon: Monitor, label: 'Total NVRs', value: stats?.totalNvrs, color: 'text-blue-400', bg: 'bg-blue-500/10' },
            { icon: Camera, label: 'Total Cameras', value: stats?.totalCameras, color: 'text-purple-400', bg: 'bg-purple-500/10' },
            { icon: Wifi, label: 'Online', value: stats?.onlineCameras, color: 'text-green-400', bg: 'bg-green-500/10' },
            { icon: WifiOff, label: 'Offline', value: stats?.offlineCameras, color: 'text-red-400', bg: 'bg-red-500/10' }
          ].map((item, _i) => (
            <motion.div
              key={item.label}
              variants={cardVariants}
              className="bg-[#1a1b2e] border border-[#2a2d50] rounded-xl p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">{item.label}</span>
                <div className={`w-8 h-8 rounded-lg ${item.bg} flex items-center justify-center`}>
                  <item.icon size={16} className={item.color} />
                </div>
              </div>
              <AnimatedCounter
                value={item.value ?? 0}
                className="text-2xl font-bold text-white"
              />
            </motion.div>
          ))}
        </motion.div>

        <h2 className="text-base font-semibold text-gray-200 mb-3">NVR Systems</h2>

        {nvrsQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" count={3} />
          </div>
        ) : nvrs.length === 0 ? (
          <div className="bg-[#1a1b2e] border border-[#2a2d50] rounded-xl p-8 text-center">
            <Monitor size={40} className="mx-auto text-gray-600 mb-3" />
            <p className="text-gray-400 text-sm">No NVR systems configured</p>
            <button
              onClick={() => navigate('nvr-form', {})}
              className="mt-3 px-4 py-2 text-sm bg-nvr-600 hover:bg-nvr-700 text-white rounded-lg transition-colors"
            >
              Add Your First NVR
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {nvrs.map((nvr) => (
              <NvrCard
                key={nvr.id}
                nvr={nvr}
                cameras={cameras}
                onNavigate={navigate}
                onRefresh={() => { nvrsQuery.refetch(); camerasQuery.refetch() }}
              />
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  )
}
