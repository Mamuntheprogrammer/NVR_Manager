import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ArrowLeft, Save, Send, MailCheck, Plus, X } from 'lucide-react'
import toast from 'react-hot-toast'
import PageTransition from '../components/PageTransition'
import { fetchEmailSettings, saveEmailSettings, testEmail } from '../api'

interface EmailSettingsProps {
  navigate: (page: string, props?: any) => void
  nvrId: number | null
}

export default function EmailSettingsPage({ navigate, nvrId }: EmailSettingsProps) {
  const [selectedNvrId, setSelectedNvrId] = useState<number | null>(nvrId)
  const [recipientInput, setRecipientInput] = useState('')
  const [testRecipient, setTestRecipient] = useState('')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)

  const [form, setForm] = useState({
    smtp_server: '',
    smtp_port: 587,
    username: '',
    password: '',
    sender_name: '',
    recipients: [] as string[],
    alert_trigger_minutes: 5,
    quiet_hours_enabled: false,
    quiet_hours_start: '22:00',
    quiet_hours_end: '07:00',
    enabled: false
  })

  const nvrsQuery = useQuery({ queryKey: ['nvrs'], queryFn: () => window.api.nvr.list() })
  const settingsQuery = useQuery({
    queryKey: ['emailSettings', selectedNvrId],
    queryFn: () => fetchEmailSettings(selectedNvrId!),
    enabled: !!selectedNvrId
  })

  useEffect(() => {
    if (settingsQuery.data) {
      const s = settingsQuery.data as any
      setForm({
        smtp_server: s.smtp_server || '',
        smtp_port: s.smtp_port || 587,
        username: s.username || '',
        password: s.password || '',
        sender_name: s.sender_name || '',
        recipients: s.recipients ? (typeof s.recipients === 'string' ? JSON.parse(s.recipients) : s.recipients) : [],
        alert_trigger_minutes: s.alert_trigger_minutes || 5,
        quiet_hours_enabled: !!s.quiet_hours_enabled,
        quiet_hours_start: s.quiet_hours_start || '22:00',
        quiet_hours_end: s.quiet_hours_end || '07:00',
        enabled: !!s.enabled
      })
    } else {
      setForm({
        smtp_server: '', smtp_port: 587, username: '', password: '',
        sender_name: '', recipients: [], alert_trigger_minutes: 5,
        quiet_hours_enabled: false, quiet_hours_start: '22:00',
        quiet_hours_end: '07:00', enabled: false
      })
    }
  }, [settingsQuery.data])

  const addRecipient = () => {
    const email = recipientInput.trim()
    if (!email) return
    if (!email.includes('@')) { toast.error('Invalid email'); return }
    if (form.recipients.includes(email)) { toast.error('Already added'); return }
    setForm((f) => ({ ...f, recipients: [...f.recipients, email] }))
    setRecipientInput('')
  }

  const removeRecipient = (email: string) => {
    setForm((f) => ({ ...f, recipients: f.recipients.filter((r) => r !== email) }))
  }

  const handleSave = async () => {
    if (!selectedNvrId) { toast.error('Select an NVR first'); return }
    setSaving(true)
    try {
      await saveEmailSettings({ ...form, nvr_id: selectedNvrId })
      toast.success('Email settings saved')
    } catch {
      toast.error('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    if (!testRecipient || !testRecipient.includes('@')) { toast.error('Enter a valid test recipient'); return }
    if (!form.smtp_server) { toast.error('SMTP server is required'); return }
    setTesting(true)
    try {
      await testEmail({
        smtpServer: form.smtp_server,
        smtpPort: form.smtp_port,
        username: form.username,
        password: form.password,
        senderName: form.sender_name,
        recipient: testRecipient
      })
      toast.success('Test email sent!')
    } catch (err: any) {
      toast.error(err.message || 'Test failed')
    } finally {
      setTesting(false)
    }
  }

  const handleSendNow = async () => {
    if (!selectedNvrId) return
    const nvr = nvrsQuery.data?.find((n: any) => n.id === selectedNvrId)
    if (!nvr) return
    try {
      await testEmail({
        smtpServer: form.smtp_server,
        smtpPort: form.smtp_port,
        username: form.username,
        password: form.password,
        senderName: form.sender_name,
        recipient: form.recipients[0] || ''
      })
      toast.success('Alert email sent')
    } catch (err: any) {
      toast.error(err.message || 'Failed to send')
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
          <h1 className="text-lg font-bold text-white mb-6">Email Alert Settings</h1>

          <div className="mb-5">
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Select NVR</label>
            <select
              value={selectedNvrId || ''}
              onChange={(e) => setSelectedNvrId(e.target.value ? parseInt(e.target.value) : null)}
              className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
            >
              <option value="">-- Select NVR --</option>
              {(nvrsQuery.data || []).map((nvr: any) => (
                <option key={nvr.id} value={nvr.id}>{nvr.name} ({nvr.ip_address})</option>
              ))}
            </select>
          </div>

          {selectedNvrId && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">SMTP Server</label>
                  <input
                    type="text"
                    value={form.smtp_server}
                    onChange={(e) => update('smtp_server', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500"
                    placeholder="smtp.gmail.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Port</label>
                  <input
                    type="number"
                    value={form.smtp_port}
                    onChange={(e) => update('smtp_port', parseInt(e.target.value) || 587)}
                    className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Username</label>
                  <input
                    type="text"
                    value={form.username}
                    onChange={(e) => update('username', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Password</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Sender Name</label>
                  <input
                    type="text"
                    value={form.sender_name}
                    onChange={(e) => update('sender_name', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500"
                    placeholder="NVR Alert"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Recipients</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {form.recipients.map((email) => (
                    <span key={email} className="flex items-center gap-1.5 px-2.5 py-1 bg-nvr-600/20 text-nvr-400 rounded-lg text-xs">
                      {email}
                      <button onClick={() => removeRecipient(email)}><X size={12} /></button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={recipientInput}
                    onChange={(e) => setRecipientInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addRecipient())}
                    className="flex-1 px-3.5 py-2 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500"
                    placeholder="email@example.com"
                  />
                  <button onClick={addRecipient} className="px-3 py-2 bg-[#232540] hover:bg-[#2c2f50] rounded-lg transition-colors">
                    <Plus size={16} className="text-gray-400" />
                  </button>
                </div>
              </div>

              <div className="border-t border-[#2a2d50] pt-5">
                <h3 className="text-sm font-medium text-gray-300 mb-3">Alert Triggers</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">Alert after offline for (minutes)</label>
                    <input
                      type="number"
                      value={form.alert_trigger_minutes}
                      onChange={(e) => update('alert_trigger_minutes', parseInt(e.target.value) || 5)}
                      className="w-full px-3.5 py-2 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-3 mt-4 cursor-pointer">
                  <div
                    className={`w-10 h-5 rounded-full transition-colors relative ${form.quiet_hours_enabled ? 'bg-nvr-500' : 'bg-gray-600'}`}
                    onClick={() => update('quiet_hours_enabled', !form.quiet_hours_enabled)}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all ${form.quiet_hours_enabled ? 'left-5' : 'left-0.5'}`} />
                  </div>
                  <span className="text-sm text-gray-300">Enable Quiet Hours</span>
                </label>

                {form.quiet_hours_enabled && (
                  <div className="flex gap-4 mt-3">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Start</label>
                      <input
                        type="time"
                        value={form.quiet_hours_start}
                        onChange={(e) => update('quiet_hours_start', e.target.value)}
                        className="px-3 py-2 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">End</label>
                      <input
                        type="time"
                        value={form.quiet_hours_end}
                        onChange={(e) => update('quiet_hours_end', e.target.value)}
                        className="px-3 py-2 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 focus:outline-none focus:border-nvr-500"
                      />
                    </div>
                  </div>
                )}

                <label className="flex items-center gap-3 mt-4 cursor-pointer">
                  <div
                    className={`w-10 h-5 rounded-full transition-colors relative ${form.enabled ? 'bg-green-500' : 'bg-gray-600'}`}
                    onClick={() => update('enabled', !form.enabled)}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all ${form.enabled ? 'left-5' : 'left-0.5'}`} />
                  </div>
                  <span className="text-sm text-gray-300">Email Alerts Enabled</span>
                </label>
              </div>

              <div className="border-t border-[#2a2d50] pt-5 space-y-3">
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Test Email Recipient</label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={testRecipient}
                      onChange={(e) => setTestRecipient(e.target.value)}
                      className="flex-1 px-3.5 py-2 bg-[#232540] border border-[#363a60] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-nvr-500"
                      placeholder="test@example.com"
                    />
                    <button
                      onClick={handleTest}
                      disabled={testing}
                      className="flex items-center gap-2 px-4 py-2 bg-[#232540] hover:bg-[#2c2f50] text-gray-300 rounded-lg text-sm transition-colors disabled:opacity-50"
                    >
                      <MailCheck size={15} />
                      {testing ? 'Sending...' : 'Test'}
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleSendNow}
                  className="flex items-center gap-2 px-4 py-2 bg-orange-600/20 hover:bg-orange-600/30 text-orange-400 rounded-lg text-sm transition-colors"
                >
                  <Send size={15} /> Send Alert Now
                </button>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 bg-nvr-600 hover:bg-nvr-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  <Save size={15} />
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>
                <button
                  onClick={() => navigate('dashboard')}
                  className="px-5 py-2.5 bg-[#232540] hover:bg-[#2c2f50] text-gray-300 rounded-lg text-sm transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </PageTransition>
  )
}
