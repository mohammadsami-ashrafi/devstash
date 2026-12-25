import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

function App() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  // --- SNIPPET STATES ---
  const [snippets, setSnippets] = useState([])
  const [title, setTitle] = useState('')
  const [code, setCode] = useState('')
  const [language, setLanguage] = useState('javascript')
  const [tags, setTags] = useState('')
  const [fetching, setFetching] = useState(false)
  const [search, setSearch] = useState('')
  const [filterLang, setFilterLang] = useState('all')
  const [editingId, setEditingId] = useState(null)

  // --- AUTH LISTENER ---
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  // --- FETCH SNIPPETS WHEN LOGGED IN ---
  useEffect(() => {
    if (session) fetchSnippets()
  }, [session])

  async function fetchSnippets() {
    setFetching(true)
    const { data, error } = await supabase
      .from('snippets')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching snippets:', error)
    } else {
      setSnippets(data || [])
    }
    setFetching(false)
  }

  // --- AUTH HANDLER ---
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
      if (!error) setMessage('Account created! You can now log in.')
    }

    if (error) setMessage(error.message)
    setLoading(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setSnippets([])
  }

  // --- CREATE SNIPPET ---
  async function handleCreateSnippet(e) {
    e.preventDefault()
    if (!title.trim() || !code.trim()) return

    const { error } = await supabase.from('snippets').insert([
      {
        title,
        code,
        language,
        tags,
        user_id: session.user.id,
      },
    ])

    if (error) {
      console.error('Error creating snippet:', error)
      alert('Failed to save snippet: ' + error.message)
    } else {
      setTitle('')
      setCode('')
      setLanguage('javascript')
      setTags('')
      fetchSnippets()
    }
  }

  // --- DELETE SNIPPET ---
  async function handleDeleteSnippet(id) {
    const { error } = await supabase.from('snippets').delete().eq('id', id)
    if (error) {
      console.error('Error deleting snippet:', error)
    } else {
      fetchSnippets()
    }
  }

  // --- UPDATE SNIPPET ---
  async function handleUpdateSnippet(id) {
    const { error } = await supabase
      .from('snippets')
      .update({ title, code, language, tags })
      .eq('id', id)

    if (error) {
      console.error('Error updating snippet:', error)
      alert('Failed to update snippet: ' + error.message)
    } else {
      setEditingId(null)
      setTitle('')
      setCode('')
      setLanguage('javascript')
      setTags('')
      fetchSnippets()
    }
  }

  // --- START EDITING ---
  function startEdit(snippet) {
    setEditingId(snippet.id)
    setTitle(snippet.title)
    setCode(snippet.code)
    setLanguage(snippet.language)
    setTags(snippet.tags || '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // --- CANCEL EDITING ---
  function cancelEdit() {
    setEditingId(null)
    setTitle('')
    setCode('')
    setLanguage('javascript')
    setTags('')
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

  // --- FILTERED SNIPPETS ---
  const filteredSnippets = snippets.filter((s) => {
    const matchesSearch =
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.code.toLowerCase().includes(search.toLowerCase()) ||
      (s.tags && s.tags.toLowerCase().includes(search.toLowerCase()))
    const matchesLang = filterLang === 'all' || s.language === filterLang
    return matchesSearch && matchesLang
  })

  // --- MAIN DASHBOARD ---
  return (
    <div className="min-h-screen bg-slate-900 text-white p-6">
      <div className="max-w-5xl mx-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-blue-400">DevStash</h1>
            <p className="text-slate-400 text-sm">{session.user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg text-sm border border-slate-700"
          >
            Log Out
          </button>
        </div>

        {/* Create / Edit Snippet Form */}
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 mb-8">
          <h2 className="text-xl font-semibold mb-4 text-blue-300">
            {editingId ? '✏️ Edit Snippet' : '+ Add New Snippet'}
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (editingId) handleUpdateSnippet(editingId)
              else handleCreateSnippet(e)
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="text"
                placeholder="Snippet Title (e.g. Fetch API helper)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
              />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="html">HTML</option>
                <option value="css">CSS</option>
                <option value="sql">SQL</option>
                <option value="bash">Bash</option>
              </select>
              <input
                type="text"
                placeholder="Tags (comma separated)"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <textarea
              placeholder="Paste your code here..."
              value={code}
              onChange={(e) => setCode(e.target.value)}
              rows={4}
              required
              className="w-full px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:border-blue-500"
            />

            <div className="flex gap-2">
              <button
                type="submit"
                className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-2 rounded-lg transition"
              >
                {editingId ? 'Update Snippet' : 'Save Snippet'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="bg-slate-700 hover:bg-slate-600 text-white px-6 py-2 rounded-lg transition"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <input
            type="text"
            placeholder="Search snippets by title or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
          />
          <select
            value={filterLang}
            onChange={(e) => setFilterLang(e.target.value)}
            className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Languages</option>
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
            <option value="html">HTML</option>
            <option value="css">CSS</option>
            <option value="sql">SQL</option>
            <option value="bash">Bash</option>
          </select>
        </div>

        {/* Snippet List */}
        <h2 className="text-xl font-semibold mb-4 text-blue-300">
          Your Snippets ({filteredSnippets.length})
        </h2>

        {fetching ? (
          <p className="text-slate-400">Loading snippets...</p>
        ) : filteredSnippets.length === 0 ? (
          <p className="text-slate-500">No snippets yet. Add your first one above! 👆</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSnippets.map((snippet) => (
              <div
                key={snippet.id}
                className="bg-slate-800 p-5 rounded-xl border border-slate-700 flex flex-col"
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg text-white">{snippet.title}</h3>
                  <div className="flex gap-3">
                    <button
                      onClick={() => startEdit(snippet)}
                      className="text-yellow-400 hover:text-yellow-300 text-sm"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(snippet.code)
                        alert('Code copied to clipboard!')
                      }}
                      className="text-blue-400 hover:text-blue-300 text-sm"
                    >
                      Copy
                    </button>
                    <button
                      onClick={() => handleDeleteSnippet(snippet.id)}
                      className="text-red-400 hover:text-red-300 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div className="flex gap-2 mb-3">
                  <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-1 rounded">
                    {snippet.language}
                  </span>
                  {snippet.tags && (
                    <span className="text-xs bg-slate-700 text-slate-300 px-2 py-1 rounded">
                      {snippet.tags}
                    </span>
                  )}
                </div>
                <pre className="bg-slate-900 p-3 rounded-lg text-sm text-green-300 overflow-x-auto font-mono flex-1">
                  {snippet.code}
                </pre>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}

export default App