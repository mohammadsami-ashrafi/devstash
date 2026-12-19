import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

function App() {
  const [status, setStatus] = useState('Checking connection...')

  useEffect(() => {
    async function checkConnection() {
      const { error } = await supabase.auth.getSession()
      if (error) {
        setStatus('❌ Connection failed: ' + error.message)
      } else {
        setStatus('✅ Connected to Supabase successfully!')
      }
    }
    checkConnection()
  }, [])

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <h1 className="text-2xl font-bold text-blue-400">{status}</h1>
    </div>
  )
}

export default App