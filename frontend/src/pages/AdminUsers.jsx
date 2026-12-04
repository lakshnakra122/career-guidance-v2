import { useEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import { Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'

function fmtDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata',
    })
  } catch {
    return iso
  }
}

function prettyKey(k) {
  return k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function Field({ label, value }) {
  return (
    <div style={{ minWidth: 150, flex: '1 1 150px' }}>
      <div className="muted" style={{ fontSize: 12.5, textTransform: 'uppercase', letterSpacing: 0.4 }}>{label}</div>
      <div style={{ fontWeight: 600, marginTop: 2 }}>{value === null || value === undefined || value === '' ? '—' : value}</div>
    </div>
  )
}

function UserDetails({ details, onClose }) {
  const { user, profile, assessments, chats } = details
  const hasProfile = profile && (profile.education || profile.cgpa || profile.target_career ||
    profile.semester || profile.tenth_percent !== null && profile.tenth_percent !== undefined ||
    profile.twelfth_percent !== null && profile.twelfth_percent !== undefined ||
    profile.interests || (profile.skills && profile.skills.length > 0))
  const pct = (v) => (v === null || v === undefined || v === '' ? null : `${v}%`)
  return (
    <div className="card" style={{ marginTop: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, flex: 1 }}>👤 {user.name}</h2>
        <button className="btn btn-ghost btn-sm" onClick={onClose}>✕ Close</button>
      </div>
      <p className="muted" style={{ marginTop: 4 }}>{user.email} · {user.role} · Joined {fmtDate(user.created_at)}</p>

      <h3 style={{ marginBottom: 8 }}>Profile</h3>
      {hasProfile ? (
        <>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <Field label="Education" value={profile.education} />
            <Field label="Semester" value={profile.semester} />
            <Field label="10th %" value={pct(profile.tenth_percent)} />
            <Field label="12th %" value={pct(profile.twelfth_percent)} />
            <Field label="CGPA" value={profile.cgpa} />
            <Field label="Target career" value={profile.target_career} />
            <Field label="Study hours / day" value={profile.hours_per_day} />
          </div>
          {profile.interests ? <p style={{ margin: '10px 0 0' }}><strong>Interests:</strong> {profile.interests}</p> : null}
          {profile.skills && profile.skills.length > 0 && (
            <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {profile.skills.map((s) => <span key={s} className="btn btn-ghost btn-sm" style={{ pointerEvents: 'none' }}>{s}</span>)}
            </div>
          )}
        </>
      ) : <p className="muted" style={{ margin: 0 }}>This user has not filled the student form / profile yet.</p>}

      <h3 style={{ margin: '22px 0 8px' }}>Assessments & Predictions ({assessments.length})</h3>
      {assessments.length === 0 && <p className="muted" style={{ margin: 0 }}>No assessment submitted yet.</p>}
      {assessments.map((a) => (
        <div key={a.id} style={{ border: '1px solid var(--line)', borderRadius: 10, padding: '10px 14px', marginBottom: 10 }}>
          <div className="muted" style={{ fontSize: 13 }}>{fmtDate(a.created_at)}</div>
          <div style={{ margin: '6px 0' }}>
            {(a.predictions || []).map((p) => (
              <div key={p.career} style={{ fontWeight: 600 }}>{p.career} — {p.match_pct}% match</div>
            ))}
          </div>
          <div className="muted" style={{ fontSize: 13.5 }}>
            {Object.entries(a.scores || {}).map(([k, v]) => `${prettyKey(k)}: ${v}`).join(' · ')}
          </div>
        </div>
      ))}

      <h3 style={{ margin: '22px 0 8px' }}>AI Mentor Chats ({chats.reduce((n, c) => n + c.messages.length, 0)} messages)</h3>
      {chats.length === 0 && <p className="muted" style={{ margin: 0 }}>No chats yet.</p>}
      {chats.map((c) => (
        <div key={c.session_id} style={{ border: '1px solid var(--line)', borderRadius: 10, padding: '10px 14px', marginBottom: 10 }}>
          <div className="muted" style={{ fontSize: 13 }}>{fmtDate(c.created_at)}</div>
          {c.messages.map((m, i) => (
            <p key={i} style={{ margin: '6px 0', fontSize: 14.5 }}>
              <strong>{m.role === 'user' ? '🧑 Student:' : '🤖 AI Mentor:'}</strong> {m.content}
            </p>
          ))}
        </div>
      ))}
    </div>
  )
}

export default function AdminUsers() {
  const { user } = useAuth()
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [details, setDetails] = useState(null)
  const [detailsError, setDetailsError] = useState('')
  const [loadingDetails, setLoadingDetails] = useState(false)
  const detailsRef = useRef(null)

  useEffect(() => {
    if (user && user.role !== 'admin') {
      setError('This page is for admins only.')
      return
    }
    api.adminUsers()
      .then((d) => setUsers(d.users || []))
      .catch((e) => setError(e.message))
  }, [user])

  const viewDetails = (id) => {
    if (selectedId === id && details) { setSelectedId(null); setDetails(null); return }
    setSelectedId(id)
    setDetails(null)
    setDetailsError('')
    setLoadingDetails(true)
    api.adminUserDetails(id)
      .then((d) => { setDetails(d); setLoadingDetails(false) })
      .catch((e) => { setDetailsError(e.message); setLoadingDetails(false) })
    setTimeout(() => detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }

  const students = users ? users.filter((u) => u.role !== 'admin').length : 0
  const admins = users ? users.filter((u) => u.role === 'admin').length : 0

  return (
    <>
      <h1>Registered Users 👥</h1>
      <p className="page-sub">
        Everyone who has signed up on this website. Click <strong>View details</strong> on any user to see
        their full record — profile, assessments with predictions, and AI mentor chats. Visible only to the admin login.
      </p>
      {error && <div className="alert alert-error">{error}</div>}
      {!users && !error && <Spinner />}

      {users && (
        <>
          <div className="grid grid-3" style={{ marginBottom: 18 }}>
            <div className="card center"><h2 style={{ margin: '4px 0' }}>{users.length}</h2><p className="muted" style={{ margin: 0 }}>Total users</p></div>
            <div className="card center"><h2 style={{ margin: '4px 0' }}>{students}</h2><p className="muted" style={{ margin: 0 }}>Students</p></div>
            <div className="card center"><h2 style={{ margin: '4px 0' }}>{admins}</h2><p className="muted" style={{ margin: 0 }}>Admins</p></div>
          </div>

          <div className="card">
            {users.map((u) => (
              <div key={u.id} style={{
                display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap',
                padding: '12px 0', borderBottom: '1px dashed var(--line)',
              }}>
                <div style={{
                  width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: 'linear-gradient(135deg,#6366f1,#d946ef)', color: '#fff',
                  fontWeight: 700, fontSize: 17,
                }}>{(u.name || '?').charAt(0).toUpperCase()}</div>
                <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{u.name}</div>
                  <div className="muted" style={{ fontSize: 13.5 }}>{u.email}</div>
                </div>
                <span className={u.role === 'admin' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
                  style={{ pointerEvents: 'none', textTransform: 'capitalize' }}>
                  {u.role}
                </span>
                <div className="muted" style={{ fontSize: 13, flex: '0 1 170px' }}>
                  Joined: {fmtDate(u.created_at)}
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => viewDetails(u.id)}>
                  {selectedId === u.id && details ? 'Hide details' : 'View details'}
                </button>
              </div>
            ))}
            {users.length === 0 && <p className="muted" style={{ margin: 0 }}>No users yet.</p>}
          </div>

          <div ref={detailsRef}>
            {loadingDetails && <div style={{ marginTop: 18 }}><Spinner /></div>}
            {detailsError && <div className="alert alert-error" style={{ marginTop: 18 }}>{detailsError}</div>}
            {details && <UserDetails details={details} onClose={() => { setDetails(null); setSelectedId(null) }} />}
          </div>

          <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>
            Note: passwords are stored encrypted (hashed) in the database — they cannot be seen by anyone, including the admin.
          </p>
        </>
      )}
    </>
  )
}
