import { useEffect, useState } from 'react'
import {
  Headset, Plus, LogOut, RefreshCw, Ticket,
  CheckCircle2, Clock3, AlertTriangle, X,
  CalendarDays, Tag, MessageSquare, User,
  Pencil, Save, ArrowLeft
} from 'lucide-react'
import api from './api'

const emptyForm = {
  title: '',
  description: '',
  category: 'general'
}

const emptyEditForm = {
  title: '',
  description: '',
  category: 'general',
  priority: 'medium',
  status: 'open'
}

const pretty = value =>
  (value || '').replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase())

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('support_token') || '')
  const [user, setUser] = useState(null)
  const [mode, setMode] = useState('login')
  const [auth, setAuth] = useState({ full_name: '', email: '', password: '' })

  const [tickets, setTickets] = useState([])
  const [stats, setStats] = useState({})

  const [form, setForm] = useState(emptyForm)
  const [editForm, setEditForm] = useState(emptyEditForm)

  const [showForm, setShowForm] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [isEditing, setIsEditing] = useState(false)

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)

  const isAdmin = user?.role === 'admin'

  async function loadData() {
    if (!token) return

    setLoading(true)
    setError('')

    try {
      const [me, ticketData, statData] = await Promise.all([
        api.get('/auth/me'),
        api.get('/tickets'),
        api.get('/dashboard/stats')
      ])

      const ticketList = Array.isArray(ticketData.data)
        ? ticketData.data
        : ticketData.data?.items || []

      setUser(me.data)
      setTickets(ticketList)
      setStats(statData.data)

      setSelectedTicket(current => {
        if (!current) return null
        return ticketList.find(t => t.id === current.id) || current
      })
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not load dashboard.')

      if (e.response?.status === 401) {
        logout()
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [token])

  async function submitAuth(e) {
    e.preventDefault()
    setError('')

    try {
      const endpoint = mode === 'login'
        ? '/auth/login'
        : '/auth/register'

      const response = await api.post(endpoint, auth)

      localStorage.setItem(
        'support_token',
        response.data.access_token
      )

      setToken(response.data.access_token)
    } catch (e) {
      setError(
        e.response?.data?.detail || 'Authentication failed.'
      )
    }
  }

  function logout() {
    localStorage.removeItem('support_token')

    setToken('')
    setUser(null)
    setTickets([])
    setSelectedTicket(null)
    setIsEditing(false)
    setError('')
  }

  async function createTicket(e) {
    e.preventDefault()
    setError('')

    try {
      await api.post('/tickets', form)

      setForm(emptyForm)
      setShowForm(false)

      await loadData()
    } catch (e) {
      setError(
        e.response?.data?.detail || 'Ticket creation failed.'
      )
    }
  }

  function openTicket(ticket) {
    setSelectedTicket(ticket)
    setIsEditing(false)
    setError('')
  }

  function startEditing() {
    if (!isAdmin || !selectedTicket) return

    setEditForm({
      title: selectedTicket.title || '',
      description: selectedTicket.description || '',
      category: selectedTicket.category || 'general',
      priority: selectedTicket.priority || 'medium',
      status: selectedTicket.status || 'open'
    })

    setIsEditing(true)
    setError('')
  }

  function cancelEditing() {
    setIsEditing(false)
    setError('')
  }

  async function saveTicketEdits(e) {
    e.preventDefault()

    if (!isAdmin || !selectedTicket) {
      setError('Only administrators can edit tickets.')
      return
    }

    setSavingEdit(true)
    setError('')

    try {
      const response = await api.patch(
        `/tickets/${selectedTicket.id}`,
        editForm
      )

      const updatedTicket = response.data

      setSelectedTicket(updatedTicket)

      setTickets(current =>
        current.map(ticket =>
          ticket.id === updatedTicket.id
            ? { ...ticket, ...updatedTicket }
            : ticket
        )
      )

      setIsEditing(false)

      const [ticketData, statData] = await Promise.all([
        api.get('/tickets'),
        api.get('/dashboard/stats')
      ])

      const ticketList = Array.isArray(ticketData.data)
        ? ticketData.data
        : ticketData.data?.items || []

      setTickets(ticketList)
      setStats(statData.data)

      const refreshedTicket = ticketList.find(
        ticket => ticket.id === updatedTicket.id
      )

      if (refreshedTicket) {
        setSelectedTicket(refreshedTicket)
      }
    } catch (e) {
      setError(
        e.response?.data?.detail || 'Could not update ticket.'
      )
    } finally {
      setSavingEdit(false)
    }
  }

  function closeTicket() {
    setSelectedTicket(null)
    setIsEditing(false)
    setError('')
  }

  if (!token) {
    return (
      <main className="auth-shell">
        <section className="auth-card">

          <div className="brand-mark">
            <Headset size={25} />
          </div>

          <p className="eyebrow">
            CUSTOMER EXPERIENCE PLATFORM
          </p>

          <h1>
            SupportDesk <span>AI</span>
          </h1>

          <p className="muted">
            A smarter workspace for customer support teams.
          </p>

          <form onSubmit={submitAuth} className="stack">

            {mode === 'register' && (
              <label>
                Full name

                <input
                  required
                  minLength="2"
                  value={auth.full_name}
                  onChange={e =>
                    setAuth({
                      ...auth,
                      full_name: e.target.value
                    })
                  }
                  placeholder="Your name"
                />
              </label>
            )}

            <label>
              Email address

              <input
                type="email"
                required
                value={auth.email}
                onChange={e =>
                  setAuth({
                    ...auth,
                    email: e.target.value
                  })
                }
                placeholder="you@example.com"
              />
            </label>

            <label>
              Password

              <input
                type="password"
                required
                minLength="8"
                value={auth.password}
                onChange={e =>
                  setAuth({
                    ...auth,
                    password: e.target.value
                  })
                }
                placeholder="At least 8 characters"
              />
            </label>

            <button className="primary full" type="submit">
              {mode === 'login' ? 'Sign in' : 'Create account'}
            </button>

          </form>

          {error && <p className="error">{error}</p>}

          <p className="switch">
            {mode === 'login'
              ? 'New here?'
              : 'Already have an account?'}

            <button
              onClick={() => {
                setMode(
                  mode === 'login' ? 'register' : 'login'
                )
                setError('')
              }}
            >
              {mode === 'login'
                ? 'Create an account'
                : 'Sign in'}
            </button>
          </p>

        </section>
      </main>
    )
  }

  return (
    <div className="app-shell">

      <aside className="sidebar">

        <div className="logo">
          <div className="brand-mark">
            <Headset size={21} />
          </div>

          <b>
            SupportDesk <span>AI</span>
          </b>
        </div>

        <div className="side-label">
          WORKSPACE
        </div>

        <div className="nav-item active">
          <Ticket size={18} /> Tickets
        </div>

        <div className="side-bottom">

          <div className="avatar">
            {user?.full_name?.[0]?.toUpperCase() || 'U'}
          </div>

          <div className="user-info">
            <b>{user?.full_name || 'Loading...'}</b>
            <small>{pretty(user?.role)}</small>
          </div>

          <button
            className="icon-btn"
            title="Log out"
            onClick={logout}
          >
            <LogOut size={17} />
          </button>

        </div>
      </aside>

      <main className="main">

        <header className="topbar">

          <div>
            <p className="eyebrow">
              CUSTOMER SUPPORT / OVERVIEW
            </p>

            <h1>Ticket workspace</h1>
          </div>

          <div className="top-actions">

            <button
              className="secondary"
              onClick={loadData}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            <button
              className="primary"
              onClick={() => setShowForm(!showForm)}
            >
              <Plus size={17} />
              New ticket
            </button>

          </div>
        </header>

        {error && (
          <div className="alert">
            {error}
          </div>
        )}

        <section className="stats-grid">

          <Stat
            icon={<Ticket />}
            label="Total tickets"
            value={stats.total_tickets ?? 0}
          />

          <Stat
            icon={<Clock3 />}
            label="Open tickets"
            value={stats.open_tickets ?? 0}
          />

          <Stat
            icon={<RefreshCw />}
            label="In progress"
            value={stats.in_progress_tickets ?? 0}
          />

          <Stat
            icon={<CheckCircle2 />}
            label="Resolved"
            value={stats.resolved_tickets ?? 0}
          />

          <Stat
            icon={<AlertTriangle />}
            label="Critical"
            value={stats.critical_tickets ?? 0}
          />

        </section>

        {showForm && (
          <section className="panel new-ticket">

            <div className="panel-heading">

              <div>
                <p className="eyebrow">
                  CUSTOMER REQUEST
                </p>

                <h2>Create a ticket</h2>
              </div>

              <button
                className="text-btn"
                onClick={() => setShowForm(false)}
              >
                Close
              </button>

            </div>

            <form
              onSubmit={createTicket}
              className="ticket-form"
            >

              <label>
                Title

                <input
                  required
                  minLength="4"
                  maxLength="180"
                  value={form.title}
                  onChange={e =>
                    setForm({
                      ...form,
                      title: e.target.value
                    })
                  }
                  placeholder="Briefly describe the issue"
                />
              </label>

              <label>
                Details

                <textarea
                  required
                  minLength="10"
                  value={form.description}
                  onChange={e =>
                    setForm({
                      ...form,
                      description: e.target.value
                    })
                  }
                  placeholder="Tell us what happened..."
                />
              </label>

              <label>
                Category

                <select
                  value={form.category}
                  onChange={e =>
                    setForm({
                      ...form,
                      category: e.target.value
                    })
                  }
                >
                  <option value="general">General</option>
                  <option value="technical">Technical</option>
                  <option value="billing">Billing</option>
                  <option value="account">Account</option>
                </select>
              </label>

              <button
                className="primary"
                type="submit"
              >
                Submit ticket
              </button>

            </form>
          </section>
        )}

        <section className="panel">

          <div className="panel-heading">

            <div>
              <p className="eyebrow">INBOX</p>

              <h2>
                Recent tickets
                <span className="count">
                  {tickets.length}
                </span>
              </h2>
            </div>

            <span className="muted small">
              {loading
                ? 'Refreshing…'
                : 'Latest 100 tickets'}
            </span>

          </div>

          {tickets.length === 0 ? (

            <div className="empty">

              <div className="empty-icon">
                <Ticket size={25} />
              </div>

              <h3>No tickets yet</h3>

              <p>
                Create a support ticket to see it here.
              </p>

              <button
                className="primary"
                onClick={() => setShowForm(true)}
              >
                <Plus size={16} />
                Create first ticket
              </button>

            </div>

          ) : (

            <div className="ticket-list">

              {tickets.map(ticket => (

                <article
                  className="ticket-row"
                  key={ticket.id}
                >

                  <button
                    type="button"
                    className="ticket-open-button"
                    onClick={() => openTicket(ticket)}
                    title={`Open ticket ${ticket.id}`}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '14px',
                      flex: 1,
                      minWidth: 0,
                      padding: 0,
                      border: 0,
                      background: 'transparent',
                      color: 'inherit',
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >

                    <div className="ticket-icon">
                      <Ticket size={18} />
                    </div>

                    <div className="ticket-content">

                      <div className="ticket-title-line">

                        <h3>
                          #{ticket.id} {ticket.title}
                        </h3>

                        <span className={`badge priority-${ticket.priority}`}>
                          {pretty(ticket.priority)}
                        </span>

                      </div>

                      <p>
                        {ticket.ai_summary || ticket.description}
                      </p>

                      <div className="meta">

                        <span>
                          {pretty(ticket.category)}
                        </span>

                        <span>•</span>

                        <span>
                          {pretty(ticket.sentiment)} sentiment
                        </span>

                        <span>•</span>

                        <span>
                          {ticket.created_at
                            ? new Date(
                                ticket.created_at
                              ).toLocaleString()
                            : ''}
                        </span>

                      </div>

                    </div>

                  </button>

                  <div className="ticket-end">

                    <span className={`badge status-${ticket.status}`}>
                      {pretty(ticket.status)}
                    </span>

                  </div>

                </article>

              ))}

            </div>
          )}

        </section>

        <footer>
          SupportDesk AI <span>•</span>
          Portfolio demo application <span>•</span>
          FastAPI + React
        </footer>

      </main>

      {selectedTicket && (

        <div
          role="presentation"
          onClick={closeTicket}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100000,
            background: 'rgba(15,23,42,0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            overflowY: 'auto'
          }}
        >

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="ticket-detail-heading"
            onClick={e => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '650px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#ffffff',
              borderRadius: '16px',
              padding: '26px',
              color: '#172033',
              boxShadow: '0 25px 80px rgba(0,0,0,0.3)'
            }}
          >

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid #edf0f5',
                paddingBottom: '16px',
                marginBottom: '20px'
              }}
            >

              <div>

                <p className="eyebrow">
                  TICKET DETAILS
                </p>

                <h2
                  id="ticket-detail-heading"
                  style={{ margin: 0 }}
                >
                  Ticket #{selectedTicket.id}
                </h2>

              </div>

              <button
                type="button"
                className="icon-btn"
                title="Close"
                onClick={closeTicket}
              >
                <X size={22} />
              </button>

            </div>

            {isEditing && isAdmin ? (

              <form
                onSubmit={saveTicketEdits}
                className="ticket-form"
              >

                <div style={{ marginBottom: '5px' }}>
                  <h3>Edit Ticket</h3>

                  <p className="muted small">
                    Update ticket information below.
                  </p>
                </div>

                <label>
                  Ticket Title

                  <input
                    required
                    minLength="4"
                    maxLength="180"
                    value={editForm.title}
                    onChange={e =>
                      setEditForm({
                        ...editForm,
                        title: e.target.value
                      })
                    }
                  />
                </label>

                <label>
                  Description

                  <textarea
                    required
                    minLength="10"
                    maxLength="10000"
                    value={editForm.description}
                    onChange={e =>
                      setEditForm({
                        ...editForm,
                        description: e.target.value
                      })
                    }
                  />
                </label>

                <label>
                  Category

                  <select
                    value={editForm.category}
                    onChange={e =>
                      setEditForm({
                        ...editForm,
                        category: e.target.value
                      })
                    }
                  >
                    <option value="general">General</option>
                    <option value="technical">Technical</option>
                    <option value="billing">Billing</option>
                    <option value="account">Account</option>
                  </select>
                </label>

                <label>
                  Priority

                  <select
                    value={editForm.priority}
                    onChange={e =>
                      setEditForm({
                        ...editForm,
                        priority: e.target.value
                      })
                    }
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </label>

                <label>
                  Status

                  <select
                    value={editForm.status}
                    onChange={e =>
                      setEditForm({
                        ...editForm,
                        status: e.target.value
                      })
                    }
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In progress</option>
                    <option value="waiting">Waiting</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </label>

                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    flexWrap: 'wrap',
                    marginTop: '10px'
                  }}
                >

                  <button
                    type="submit"
                    className="primary"
                    disabled={savingEdit}
                  >
                    <Save size={16} />

                    {savingEdit
                      ? 'Saving Changes...'
                      : 'Save Changes'}
                  </button>

                  <button
                    type="button"
                    className="secondary"
                    onClick={cancelEditing}
                    disabled={savingEdit}
                  >
                    <ArrowLeft size={16} />
                    Cancel
                  </button>

                </div>

              </form>

            ) : (

              <>

                <h3
                  style={{
                    fontSize: '20px',
                    marginBottom: '15px'
                  }}
                >
                  {selectedTicket.title}
                </h3>

                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    flexWrap: 'wrap',
                    marginBottom: '22px'
                  }}
                >

                  <span className={`badge status-${selectedTicket.status}`}>
                    {pretty(selectedTicket.status)}
                  </span>

                  <span className={`badge priority-${selectedTicket.priority}`}>
                    {pretty(selectedTicket.priority)} Priority
                  </span>

                </div>

                <div className="detail-section">

                  <h4>
                    <MessageSquare size={17} />
                    Description
                  </h4>

                  <p>
                    {selectedTicket.description || 'No description available.'}
                  </p>

                </div>

                {selectedTicket.ai_summary && (

                  <div className="detail-section">

                    <h4>AI Summary</h4>

                    <p>
                      {selectedTicket.ai_summary}
                    </p>

                  </div>

                )}

                <div className="detail-info-grid">

                  <div>
                    <span>
                      <Tag size={15} /> Category
                    </span>

                    <strong>
                      {pretty(selectedTicket.category)}
                    </strong>
                  </div>

                  <div>
                    <span>Sentiment</span>

                    <strong>
                      {pretty(selectedTicket.sentiment)}
                    </strong>
                  </div>

                  <div>
                    <span>
                      <CalendarDays size={15} /> Created
                    </span>

                    <strong>
                      {selectedTicket.created_at
                        ? new Date(
                            selectedTicket.created_at
                          ).toLocaleString()
                        : 'Not available'}
                    </strong>
                  </div>

                  <div>
                    <span>
                      <User size={15} /> Ticket ID
                    </span>

                    <strong>
                      #{selectedTicket.id}
                    </strong>
                  </div>

                </div>

                {isAdmin && (

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      marginTop: '24px'
                    }}
                  >

                    <button
                      type="button"
                      className="primary"
                      onClick={startEditing}
                    >
                      <Pencil size={16} />
                      Edit Ticket
                    </button>

                  </div>

                )}

              </>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
                marginTop: '22px',
                paddingTop: '18px',
                borderTop: '1px solid #edf0f5'
              }}
            >

              <button
                type="button"
                className="secondary"
                onClick={closeTicket}
              >
                Close
              </button>

              {!isEditing && (
                <button
                  type="button"
                  className="secondary"
                  onClick={loadData}
                  disabled={loading}
                >
                  <RefreshCw size={16} />
                  Refresh details
                </button>
              )}

            </div>

          </section>

        </div>
      )}

    </div>
  )
}

function Stat({ icon, label, value }) {
  return (
    <div className="stat-card">

      <div className="stat-icon">
        {icon}
      </div>

      <p>{label}</p>

      <strong>{value}</strong>

    </div>
  )
}