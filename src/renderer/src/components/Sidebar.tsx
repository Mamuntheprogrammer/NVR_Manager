import {
  LayoutDashboard, Camera, Monitor, AlertTriangle, Settings as SettingsIcon,
  BarChart3, Plus, Mail
} from 'lucide-react'

type Page = 'dashboard' | 'nvr-detail' | 'nvr-form' | 'email-settings' | 'cameras' | 'alerts' | 'reports' | 'settings'

interface SidebarProps {
  currentPage: Page
  navigate: (page: Page, props?: any) => void
}

const navItems: { page: Page; label: string; icon: React.ReactNode }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={19} /> },
  { page: 'cameras', label: 'Cameras', icon: <Camera size={19} /> },
  { page: 'alerts', label: 'Alert Log', icon: <AlertTriangle size={19} /> },
  { page: 'reports', label: 'Reports', icon: <BarChart3 size={19} /> },
  { page: 'settings', label: 'Settings', icon: <SettingsIcon size={19} /> },
]

export default function Sidebar({ currentPage, navigate }: SidebarProps) {
  return (
    <aside className="w-56 flex-shrink-0 bg-[#14152a] border-r border-[#2a2d50] flex flex-col">
      <div className="p-5 border-b border-[#2a2d50]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-nvr-600 flex items-center justify-center">
            <Monitor size={16} className="text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">NVR Manager</h1>
            <p className="text-[10px] text-gray-500">Pro v1.0</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.page}
            onClick={() => navigate(item.page)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              currentPage === item.page
                ? 'bg-nvr-600/20 text-nvr-400 border border-nvr-600/30'
                : 'text-gray-400 hover:text-gray-200 hover:bg-[#1e1f38]'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-3 border-t border-[#2a2d50] space-y-1">
        <button
          onClick={() => navigate('nvr-form', {})}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:text-gray-200 hover:bg-[#1e1f38] transition-all duration-200"
        >
          <Plus size={19} />
          Add NVR
        </button>
        <button
          onClick={() => navigate('email-settings', { nvrId: null })}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:text-gray-200 hover:bg-[#1e1f38] transition-all duration-200"
        >
          <Mail size={19} />
          Email Settings
        </button>
      </div>
    </aside>
  )
}
