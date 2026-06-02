import './index.css'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import App from './App'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 2,
      staleTime: 30000
    }
  }
})

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <App />
    <Toaster
      position="bottom-right"
      toastOptions={{
        style: {
          background: '#232540',
          color: '#e0e0e0',
          border: '1px solid #363a60',
          borderRadius: '8px'
        },
        success: { iconTheme: { primary: '#22c55e', secondary: '#232540' } },
        error: { iconTheme: { primary: '#ef4444', secondary: '#232540' } }
      }}
    />
  </QueryClientProvider>
)
