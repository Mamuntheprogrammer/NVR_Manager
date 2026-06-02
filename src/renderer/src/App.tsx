import { useState, useEffect, useCallback } from 'react'
import { AnimatePresence } from 'framer-motion'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import NvrDetail from './pages/NvrDetail'
import NvrForm from './pages/NvrForm'
import EmailSettings from './pages/EmailSettings'
import CameraManagement from './pages/CameraManagement'
import AlertLog from './pages/AlertLog'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import { getSetting, setSetting } from './api'

type Page = 'dashboard' | 'nvr-detail' | 'nvr-form' | 'email-settings' | 'cameras' | 'alerts' | 'reports' | 'settings'

function App(): React.JSX.Element {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard')
  const [pageProps, setPageProps] = useState<any>({})
  const [theme, setThemeState] = useState<'dark' | 'light'>('dark')

  useEffect(() => {
    getSetting('theme').then((val) => {
      const t = val === 'light' ? 'light' : 'dark'
      setThemeState(t)
      document.documentElement.classList.toggle('dark', t === 'dark')
      document.documentElement.classList.toggle('light', t === 'light')
    })
  }, [])

  const setTheme = useCallback(async (t: 'dark' | 'light') => {
    setThemeState(t)
    document.documentElement.classList.toggle('dark', t === 'dark')
    document.documentElement.classList.toggle('light', t === 'light')
    await setSetting('theme', t)
  }, [])

  const navigate = useCallback((page: Page, props?: any) => {
    setCurrentPage(page)
    setPageProps(props || {})
  }, [])

  const navigateStr = useCallback((page: string, props?: any) => {
    navigate(page as Page, props)
  }, [navigate])

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard key="dashboard" navigate={navigateStr} />
      case 'nvr-detail':
        return <NvrDetail key="nvr-detail" navigate={navigateStr} nvrId={pageProps.nvrId} />
      case 'nvr-form':
        return <NvrForm key="nvr-form" navigate={navigateStr} nvrId={pageProps.nvrId} />
      case 'email-settings':
        return <EmailSettings key="email-settings" navigate={navigateStr} nvrId={pageProps.nvrId} />
      case 'cameras':
        return <CameraManagement key="cameras" _navigate={navigateStr} />
      case 'alerts':
        return <AlertLog key="alerts" _navigate={navigateStr} />
      case 'reports':
        return <Reports key="reports" _navigate={navigateStr} />
      case 'settings':
        return <Settings key="settings" _navigate={navigateStr} setTheme={setTheme} theme={theme} />
    }
  }

  return (
    <div className={`flex h-screen ${theme === 'dark' ? 'bg-[#0f1023] text-gray-200' : 'bg-gray-50 text-gray-900'}`}>
      <Sidebar currentPage={currentPage} navigate={navigate} />
      <main className="flex-1 overflow-auto p-6">
        <AnimatePresence mode="wait">
          {renderPage()}
        </AnimatePresence>
      </main>
    </div>
  )
}

export default App
