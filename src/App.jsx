import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

function App() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  async function handleAuth(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    let error
    if (isLogin) {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
      error = loginError
    } else {
      const { error: signupError } = await supabase.auth.signUp({ email, password })
      error = signupError
      if (!error) setMessage('Account created! You can now log in (or check your email for confirmation).')
    }

    if (error) setMessage(error.message)
    setLoading(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  // --- AUTH SCREEN ---
  if (!session) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-slate-800 p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-700">
          <h1 className="text-3xl font-bold text-blue-400 text-center mb-2">DevStash</h1>
          <p className="text-slate-400 text-center mb-6">
            {isLogin ? 'Welcome back! Log in to your stash.' : 'Create an account to start stashing.'}
          </p>

          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="text-sm text-slate-300 block mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="text-sm text-slate-300 block mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                placeholder="••••••••"
              />
            </div>

            {message && (
              <p className="text-sm text-yellow-400 bg-yellow-400/10 p-2 rounded">{message}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 rounded-lg transition disabled:opacity-50"
            >
              {loading ? 'Please wait...' : isLogin ? 'Log In' : 'Sign Up'}
            </button>
          </form>

          <p className="text-center text-slate-400 text-sm mt-6">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={() => { setIsLogin(!isLogin); setMessage('') }}
              className="text-blue-400 hover:underline font-medium"
            >
              {isLogin ? 'Sign up' : 'Log in'}
            </button>
          </p>
        </div>
      </div>
    )
  }

  // --- LOGGED IN DASHBOARD PLACEHOLDER ---
  return (
    <div className="min-h-screen bg-slate-900 text-white p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-blue-400">DevStash</h1>
          <button
            onClick={handleLogout}
            className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg text-sm border border-slate-700"
          >
            Log Out
          </button>
        </div>

        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 text-center">
          <p className="text-slate-300">You are logged in as: <strong>{session.user.email}</strong></p>
          <p className="text-slate-500 text-sm mt-2">Next: We will build the snippet manager here!</p>
        </div>
      </div>
    </div>
  )
}

export default App