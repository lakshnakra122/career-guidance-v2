import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'

const TABLE_NOTES = {
  users: 'Registered accounts — naam, email, role. Passwords are hashed, isiliye yahan nahi dikhte.',
  profiles: 'Har student ki bhari hui details — education, semester, 10th %, 12th %, CGPA, skills.',
  assessments: 'Student Form ke scores aur KNN predictions.',
  chat_sessions: 'AI Mentor chat sessions.',
  chat_messages: 'AI Mentor chats ke saare messages.',
  llm_cache: 'AI replies ka cache — same sawal dobara aaye to fast reply ke liye.',
}

function DataTable({ rows }) {
  if (!rows || rows.length === 0) return <p className="muted" style={{ margin: 0 }}>No rows yet.</p>
  const cols = Object.keys(rows[0])
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13.5 }}>
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c} style={{
                textAlign: 'left', padding: '7px 10px', borderBottom: '2px solid var(--line)',
                whiteSpace: 'nowrap', color: 'var(--muted, #666)',
              }}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {cols.map((c) => (
                <td key={c} style={{
                  padding: '7px 10px', borderBottom: '1px dashed var(--line)',
                  maxWidth: 340, wordBreak: 'break-word', verticalAlign: 'top',
                }}>{r[c] === null || r[c] === undefined ? '—' : String(r[c])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function AdminDatabase() {
  const { user } = useAuth()
  const [tables, setTables] = useState(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState('users')
  const [downloading, setDownloading] = useState(false)
  const [downloaded, setDownloaded] = useState('')

  useEffect(() => {
    if (user && user.role !== 'admin') {
      setError('This page is for admins only.')
      return
    }
    api.adminDatabase()
      .then((d) => setTables(d.tables || {}))
      .catch((e) => setError(e.message))
  }, [user])

  async function download() {
    setDownloading(true); setError(''); setDownloaded('')
    try {
      const { blob, filename } = await api.downloadDatabase()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = filename; a.click()
      URL.revokeObjectURL(url)
      setDownloaded(filename)
    } catch (e) {
      setError(e.message)
    } finally {
      setDownloading(false)
    }
  }

  const names = tables ? Object.keys(tables) : []

  return (
    <>
      <h1>Database 🗄️</h1>
      <p className="page-sub">
        Pura database, table by table — file ka naam <strong>career_guidance.db</strong> (SQLite),
        backend server pe store hoti hai. Ye page sirf admin ko dikhta hai.
      </p>
      {error && <div className="alert alert-error">{error}</div>}
      {!tables && !error && <Spinner />}

      {tables && (
        <>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
            <button className="btn btn-primary" onClick={download} disabled={downloading}>
              {downloading ? 'Downloading…' : '⬇ Download database file (.db)'}
            </button>
            {downloaded && <span className="muted">Downloaded: {downloaded} — is file ko "DB Browser for SQLite" me khol sakte ho.</span>}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {names.map((n) => (
              <button key={n}
                className={`btn btn-sm ${open === n ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setOpen(n)}>
                {n} ({tables[n].length})
              </button>
            ))}
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>{open} — {tables[open].length} row(s)</h3>
            <p className="muted" style={{ marginTop: 0, fontSize: 13.5 }}>{TABLE_NOTES[open] || ''}</p>
            <DataTable rows={tables[open]} />
          </div>
        </>
      )}
    </>
  )
}
