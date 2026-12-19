import { useQuery } from '@tanstack/react-query'
import { Landmark, Database, Server } from 'lucide-react'
import api from './services/api'

function App() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['health'],
    queryFn: async () => {
      const response = await api.get('/health')
      return response.data
    },
    retry: false,
  })

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-lg">

        <Landmark
          size={48}
          className="text-blue-900 mb-4"
        />

        <h1 className="text-4xl font-bold text-slate-900">
          CivicPulse
        </h1>

        <p className="text-slate-500 mt-2">
          Constituency Operations Platform
        </p>

        <p className="text-sm text-slate-400 mt-1">
          Shivajinagar, Pune
        </p>

        <div className="border-t my-6" />

        <div className="flex items-center gap-3 mb-4">
          <Server size={22} />
          <span>Backend API</span>

          <span className="ml-auto font-medium">
            {isLoading
              ? 'Checking...'
              : isError
              ? 'Unavailable'
              : 'Connected'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Database size={22} />
          <span>PostgreSQL</span>

          <span className="ml-auto font-medium">
            {data?.database === 'connected'
              ? 'Connected'
              : 'Not verified'}
          </span>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isLoading}
          className="mt-6 w-full bg-blue-900 text-white
                     rounded-lg py-3 hover:bg-blue-800
                     disabled:opacity-50"
        >
          Check System Status
        </button>

      </div>
    </main>
  )
}

export default App
