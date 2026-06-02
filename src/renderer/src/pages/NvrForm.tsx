import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ArrowLeft, Save } from 'lucide-react'
import toast from 'react-hot-toast'
import PageTransition from '../components/PageTransition'
import { fetchNvr, createNvr, updateNvr } from '../api'

interface NvrFormProps {
  navigate: (page: string, props?: any) => void
  nvrId?: number
}

export default function NvrForm({ navigate, nvrId }: NvrFormProps) {
  const isEditing = !!nvrId
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    ip_address: '',
    port: 80,
    username: '',
    password: '',
    location: '',
    polling_interval: 60,
    notes: '',
    enabled: 1
  })

  const nvrQuery = useQuery({
    queryKey: ['nvr', nvrId],
    queryFn: () => fetchNvr(nvrId!),
    enabled: isEditing
  })

  useEffect(() => {
    if (nvrQuery.data) {
      setForm({
        name: nvrQuery.data.name,
        ip_address: nvrQuery.data.ip_address,
        port: nvrQuery.data.port,
        username: nvrQuery.data.username || '',
        password: nvrQuery.data.password || '',
        location: nvrQuery.data.location || '',
        polling_interval: nvrQuery.data.polling_interval,
        notes: nvrQuery.data.notes || '',
        enabled: nvrQuery.data.enabled
      })
    }
  }, [nvrQuery.data])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('Name is required'); return }
    if (!form.ip_address.trim()) { toast.error('IP address is required'); return }

    setSaving(true)
    try {
      if (isEditing) {
        await updateNvr(nvrId!, form)
        toast.success('NVR updated')
      } else {
        await createNvr(form)
        toast.success('NVR created')
      }
      navigate('dashboard')
    } catch (err: any) {
      toast.error(err.message || 'Failed to save NVR')
    } finally {
      setSaving(false)
    }
  }

  const update = (field: string, value: any) => setForm((f) => ({ ...f, [field]: value }))

  return (
    <PageTransition>
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => navigate('dashboard')}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200 mb-4 transition-colors"
        >
          <ArrowLeft size={15} /> Back
        </button>

        <motion.div
          className="bg-[#1a1b2e] border border-[#2a2d50] rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-lg font-bold text-white mb-6">
            {isEditing ? 'Edit NVR' : 'Add New NVR'}
          </h1>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-1.5">NVR Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500 transition-colors"
                  placeholder="Main Office NVR"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">IP Address *</label>
                <input
                  type="text"
                  value={form.ip_address}
                  onChange={(e) => update('ip_address', e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500 transition-colors"
                  placeholder="192.168.1.100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Port</label>
                <input
                  type="number"
                  value={form.port}
                  onChange={(e) => update('port', parseInt(e.target.value) || 80)}
                  className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Username</label>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => update('username', e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Password</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Location</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => update('location', e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500 transition-colors"
                  placeholder="Building A"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Polling Interval</label>
                <select
                  value={form.polling_interval}
                  onChange={(e) => update('polling_interval', parseInt(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500 transition-colors"
                >
                  <option value={30}>30 seconds</option>
                  <option value={60}>1 minute</option>
                  <option value={300}>5 minutes</option>
                </select>
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => update('notes', e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500 transition-colors resize-none"
                />
              </div>

              <div className="col-span-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <div
                    className={`w-10 h-5 rounded-full transition-colors relative ${form.enabled ? 'bg-green-500' : 'bg-gray-600'}`}
                    onClick={() => update('enabled', form.enabled ? 0 : 1)}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all ${form.enabled ? 'left-5' : 'left-0.5'}`} />
                  </div>
                  <span className="text-sm text-gray-300">NVR Enabled</span>
                </label>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2.5 bg-nvr-600 hover:bg-nvr-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
              >
                <Save size={15} />
                {saving ? 'Saving...' : isEditing ? 'Update NVR' : 'Create NVR'}
              </button>
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="px-5 py-2.5 bg-[#232540] hover:bg-[#2c2f50] text-gray-300 rounded-lg text-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </PageTransition>
  )
}
