import { useState, useEffect } from 'react'
import Header from './components/Header'
import ServiceCard from './components/ServiceCard'
import services from './config'

function App() {
  const [statuses, setStatuses] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/services')
        if (!res.ok) throw new Error('Error al obtener estado')
        const data = await res.json()
        const map = {}
        data.forEach((s) => { map[s.id] = s.status })
        setStatuses(map)
        setError(null)
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }

    fetchStatus()
    const interval = setInterval(fetchStatus, 30000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="min-h-screen p-6 max-w-3xl mx-auto">
      <Header />
      {error && (
        <div className="mb-6 p-3 rounded-lg bg-red-900/20 border border-red-800 text-red-400 text-sm">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {services.map((s) => (
          <ServiceCard
            key={s.id}
            name={s.name}
            icon={s.icon}
            url={s.url}
            status={loading ? 'loading' : statuses[s.id] || 'stopped'}
          />
        ))}
      </div>
    </div>
  )
}

export default App
