
import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock3,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Search,
  Sun,
  Trash2,
  Eye,
  EyeOff,
  X,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import './App.css'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000'

// API request helper
async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  const text = await response.text()
  let data = {}

  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    data = { message: text }
  }

  if (!response.ok) {
    throw new Error(
      data.message || data.error || `Request failed (${response.status})`,
    )
  }

  return data
}

// Extract user from API response
function getUser(data) {
  return data?.user || data?.data?.user || data?.data || data
}

// Normalize task response
function getTaskList(data) {
  const list = Array.isArray(data)
    ? data
    : data?.tasks || data?.data?.tasks || data?.data || []

  if (!Array.isArray(list)) return []

  return list.map((item) => ({
    _id: item._id || item.id,
    task: item.task || item.title || '',
    is_completed: Boolean(item.is_completed ?? item.completed),
    email: item.email || '',
  }))
}

function App() {
  const [user, setUser] = useState(null)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Authentication states
  const [page, setPage] = useState('login')
  const [authMode, setAuthMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // OTP verification states
  const [otp, setOtp] = useState('')
  const [verificationEmail, setVerificationEmail] = useState('')
  const [verificationStep, setVerificationStep] = useState(false)

  // Task states
  const [newTask, setNewTask] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingText, setEditingText] = useState('')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

  // Theme
  const [theme, setTheme] = useState(
    () => localStorage.getItem('taskify-theme') || 'light',
  )

  // Alerts
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Strong password validation
  const isStrongPassword = (value) =>
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,15}$/.test(value)

  // Theme effect
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('taskify-theme', theme)
  }, [theme])

  // Check existing login session
  useEffect(() => {
    checkSession()
  }, [])

  async function checkSession() {
    try {
      const data = await apiRequest('/auth/me')
      const currentUser = getUser(data)

      setUser(currentUser)
      setPage('dashboard')
      await loadTasks()
    } catch {
      setUser(null)
      setPage('login')
    } finally {
      setLoading(false)
    }
  }

  // Fetch tasks
  async function loadTasks() {
    const data = await apiRequest('/auth/me/to_do')
    setTasks(getTaskList(data))
  }

  // Clear alerts
  function clearAlerts() {
    setMessage('')
    setError('')
  }

  // Login and registration
  async function handleAuth(event) {
    event.preventDefault()
    clearAlerts()

    if (!email.trim()) {
      setError('Please enter your email address.')
      return
    }

    if (authMode === 'register') {
      if (!name.trim()) {
        setError('Please enter your full name.')
        return
      }

      if (!isStrongPassword(password)) {
        setError(
          'Password must be 8–15 characters and include uppercase, lowercase, number and special character.',
        )
        return
      }
    }

    setSubmitting(true)

    try {
      if (authMode === 'register') {
        // Register and send OTP
        const data = await apiRequest('/login/register', {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
          }),
        })

        // Open OTP verification screen
        setVerificationEmail(
          data.email || email.trim().toLowerCase(),
        )
        setVerificationStep(true)
        setMessage(
          data.message || 'Verification code sent to your email.',
        )
        setPassword('')
        setOtp('')
      } else {
        // Login
        await apiRequest('/login', {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
          }),
        })

        const userData = await apiRequest('/auth/me')

        setUser(getUser(userData))
        await loadTasks()
        setPage('dashboard')
        setPassword('')
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // Verify OTP
  async function handleVerify(event) {
    event.preventDefault()
    clearAlerts()

    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter a valid 6-digit OTP.')
      return
    }

    setSubmitting(true)

    try {
      const data = await apiRequest('/verify', {
        method: 'POST',
        body: JSON.stringify({
          email: verificationEmail,
          otp,
        }),
      })

      // Backend creates the account and sets the authentication cookie
      let currentUser = data.user

      if (!currentUser) {
        const userData = await apiRequest('/auth/me')
        currentUser = getUser(userData)
      }

      setUser(currentUser)
      await loadTasks()

      setVerificationStep(false)
      setOtp('')
      setPassword('')
      setPage('dashboard')
      setMessage('')
      setError('')
    } catch (err) {
      setError(err.message || 'OTP verification failed.')
    } finally {
      setSubmitting(false)
    }
  }

  // Resend OTP
  async function handleResendOtp() {
    clearAlerts()
    setSubmitting(true)

    try {
      const data = await apiRequest('/register/resend', {
        method: 'POST',
        body: JSON.stringify({
          email: verificationEmail,
        }),
      })

      setMessage(data.message || 'A new verification code was sent.')
      setOtp('')
    } catch (err) {
      setError(err.message || 'Unable to resend verification code.')
    } finally {
      setSubmitting(false)
    }
  }

  // Return to registration from OTP screen
  function handleBackToRegister() {
    clearAlerts()
    setVerificationStep(false)
    setOtp('')
    setAuthMode('register')
  }

  // Logout
  async function handleLogout() {
    clearAlerts()

    try {
      await apiRequest('/logout', { method: 'POST' })
    } catch (err) {
      setError(err.message)
    } finally {
      setUser(null)
      setTasks([])
      setPage('login')
      setAuthMode('login')
      setVerificationStep(false)
      setPassword('')
    }
  }

  // Add task
  async function handleAddTask(event) {
    event.preventDefault()

    const taskText = newTask.trim()
    if (!taskText) return

    clearAlerts()
    setSubmitting(true)

    try {
      await apiRequest('/auth/me/to_do', {
        method: 'POST',
        body: JSON.stringify({
          task: taskText,
          is_completed: false,
          email: user?.email,
        }),
      })

      setNewTask('')
      await loadTasks()
    } catch (err) {
      setError(err.message || 'Unable to add task.')
    } finally {
      setSubmitting(false)
    }
  }

  // Complete or uncomplete task
  async function handleToggleTask(task) {
    if (!task._id) {
      setError('This task does not have an ID. Check the backend response.')
      return
    }

    clearAlerts()

    try {
      await apiRequest(`/auth/me/to_do/${task._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          task: task.task,
          is_completed: !task.is_completed,
          email: user?.email,
        }),
      })

      await loadTasks()
    } catch (err) {
      setError(err.message || 'Unable to update task.')
    }
  }

  // Save edited task
  async function handleSaveEdit(task) {
    const updatedText = editingText.trim()

    if (!updatedText || !task._id) return

    clearAlerts()

    try {
      await apiRequest(`/auth/me/to_do/${task._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          task: updatedText,
          is_completed: task.is_completed,
          email: user?.email,
        }),
      })

      setEditingId(null)
      setEditingText('')
      await loadTasks()
    } catch (err) {
      setError(err.message || 'Unable to edit task.')
    }
  }

  // Delete task
  async function handleDeleteTask(taskId) {
    if (!taskId) {
      setError('Task ID is missing. Check the backend response.')
      return
    }

    clearAlerts()

    try {
      await apiRequest(`/auth/me/to_do/${taskId}`, {
        method: 'DELETE',
      })

      await loadTasks()
    } catch (err) {
      setError(err.message || 'Unable to delete task.')
    }
  }

  // Delete all completed tasks
  async function handleClearCompleted() {
    const completedTasks = tasks.filter(
      (task) => task.is_completed,
    )

    if (!completedTasks.length) return

    clearAlerts()

    try {
      await Promise.all(
        completedTasks.map((task) => {
          if (!task._id) {
            throw new Error('A completed task is missing its ID.')
          }

          return apiRequest(`/auth/me/to_do/${task._id}`, {
            method: 'DELETE',
          })
        }),
      )

      await loadTasks()
    } catch (err) {
      setError(err.message || 'Unable to clear completed tasks.')
      await loadTasks()
    }
  }

  // Task statistics
  const completedCount = tasks.filter(
    (task) => task.is_completed,
  ).length

  const pendingCount = tasks.length - completedCount

  const progress = tasks.length
    ? Math.round((completedCount / tasks.length) * 100)
    : 0

  // Filter and search tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesFilter =
        filter === 'all' ||
        (filter === 'completed' && task.is_completed) ||
        (filter === 'pending' && !task.is_completed)

      const matchesSearch = task.task
        .toLowerCase()
        .includes(search.toLowerCase())

      return matchesFilter && matchesSearch
    })
  }, [tasks, filter, search])

  // Loading screen
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader" />
        <p>Loading Taskify...</p>
      </div>
    )
  }

  // Authentication pages
  if (page !== 'dashboard' || !user) {
    return (
      <main className="auth-page">
        <section className="auth-card">

          <div className="auth-brand">
            <div className="brand-icon">
              <ClipboardList size={25} />
            </div>
            <span>Taskify</span>
          </div>

          <div className="auth-heading">
            {verificationStep ? (
              <>
                <div className="brand-icon">
                  <ShieldCheck size={25} />
                </div>
                <p className="eyebrow">EMAIL VERIFICATION</p>
                <h1>Verify your email</h1>
                <p>
                  We've sent a 6-digit verification code to
                  <strong> {verificationEmail}</strong>.
                  Please enter it below.
                </p>
              </>
            ) : (
              <>
                <p className="eyebrow">
                  YOUR PERSONAL PRODUCTIVITY SPACE
                </p>
                <h1>
                  {authMode === 'login'
                    ? 'Welcome back!'
                    : 'Create account'}
                </h1>
                <p>
                  {authMode === 'login'
                    ? 'Log in to organize your day and stay focused.'
                    : 'Sign up to start managing your daily tasks.'}
                </p>
              </>
            )}
          </div>

          {error && (
            <div className="alert error-alert">
              {error}
            </div>
          )}

          {message && (
            <div className="alert success-alert">
              {message}
            </div>
          )}

          {/* OTP verification form */}
          {verificationStep ? (
            <form
              className="auth-form"
              onSubmit={handleVerify}
            >
              <label>
                <span className="label-with-icon">
                  <Mail size={16} />
                  Verification code
                </span>

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Enter 6-digit OTP"
                  maxLength={6}
                  value={otp}
                  onChange={(event) =>
                    setOtp(
                      event.target.value
                        .replace(/\D/g, '')
                        .slice(0, 6),
                    )
                  }
                  required
                />
              </label>

              <button
                className="primary-button auth-submit"
                type="submit"
                disabled={submitting || otp.length !== 6}
              >
                {submitting ? 'Verifying...' : 'Verify email'}
              </button>

              <button
                className="text-button otp-resend"
                type="button"
                onClick={handleResendOtp}
                disabled={submitting}
              >
                Resend verification code
              </button>

              <button
                className="text-button otp-back"
                type="button"
                onClick={handleBackToRegister}
                disabled={submitting}
              >
                Back to registration
              </button>
            </form>
          ) : (
            /* Login and registration form */
            <form
              className="auth-form"
              onSubmit={handleAuth}
            >
              {authMode === 'register' && (
                <label>
                  Full name
                  <input
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    required
                  />
                </label>
              )}

              <label>
                Email address
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  required
                />
              </label>

              <label>
                Password

                <div className="password-field">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    aria-label={
                      showPassword
                        ? 'Hide password'
                        : 'Show password'
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>

                {authMode === 'register' && (
                  <small className="field-hint">
                    8–15 characters, uppercase, lowercase,
                    number and special character.
                  </small>
                )}
              </label>

              <button
                className="primary-button auth-submit"
                type="submit"
                disabled={submitting}
              >
                {submitting
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Log in'
                    : 'Create account'}
              </button>
            </form>
          )}

          {!verificationStep && (
            <p className="auth-switch">
              {authMode === 'login'
                ? "Don't have an account?"
                : 'Already have an account?'}

              <button
                type="button"
                onClick={() => {
                  clearAlerts()
                  setAuthMode(
                    authMode === 'login' ? 'register' : 'login',
                  )
                  setPassword('')
                  setShowPassword(false)
                }}
              >
                {authMode === 'login' ? 'Sign up' : 'Log in'}
              </button>
            </p>
          )}

          <button
            className="auth-theme-button"
            onClick={() =>
              setTheme(theme === 'light' ? 'dark' : 'light')
            }
            type="button"
          >
            {theme === 'light' ? (
              <Moon size={17} />
            ) : (
              <Sun size={17} />
            )}

            {theme === 'light' ? 'Dark mode' : 'Light mode'}
          </button>

        </section>
      </main>
    )
  }

  // Main dashboard
  return (
    <main className="app-shell">

      {/* Sidebar */}
      <aside className="sidebar">

        <div className="sidebar-brand">
          <div className="brand-icon">
            <ClipboardList size={24} />
          </div>
          <span>Taskify</span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <button
          className={`nav-item ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          <ClipboardList size={19} />
          <span>All tasks</span>
          <span className="nav-count">{tasks.length}</span>
        </button>

        <button
          className={`nav-item ${filter === 'pending' ? 'active' : ''}`}
          onClick={() => setFilter('pending')}
        >
          <Clock3 size={19} />
          <span>In progress</span>
          <span className="nav-count">{pendingCount}</span>
        </button>

        <button
          className={`nav-item ${filter === 'completed' ? 'active' : ''}`}
          onClick={() => setFilter('completed')}
        >
          <CheckCircle2 size={19} />
          <span>Completed</span>
          <span className="nav-count">{completedCount}</span>
        </button>

        <div className="sidebar-bottom">

          <div className="profile-card">
            <div className="avatar">
              {(user?.name || user?.email || 'U')
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="profile-info">
              <strong>{user?.name || 'Taskify User'}</strong>
              <span>{user?.email || ''}</span>
            </div>
          </div>

          <button
            className="nav-item"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Log out</span>
          </button>

        </div>
      </aside>

      {/* Main content */}
      <section className="main-content">

        <header className="topbar">
          <div>
            <p className="eyebrow">
              YOUR PRODUCTIVITY DASHBOARD
            </p>
            <h1>My Tasks</h1>
          </div>

          <button
            className="icon-button theme-button"
            title="Toggle theme"
            onClick={() =>
              setTheme(theme === 'light' ? 'dark' : 'light')
            }
          >
            {theme === 'light' ? (
              <Moon size={19} />
            ) : (
              <Sun size={19} />
            )}
          </button>
        </header>

        {error && (
          <div className="alert error-alert dashboard-alert">
            {error}
            <button
              onClick={() => setError('')}
              aria-label="Close error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <section className="welcome-section">
          <div>
            <h2>
              Hello, {user?.name?.split(' ')[0] || 'there'}!
            </h2>
            <p>Make today count. One task at a time.</p>
          </div>

          <div className="date-chip">
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'short',
            })}
          </div>
        </section>

        {/* Statistics */}
        <section className="stats-grid">

          <article className="stat-card">
            <div className="stat-icon purple">
              <ClipboardList size={21} />
            </div>
            <div>
              <span>Total tasks</span>
              <strong>{tasks.length}</strong>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-icon orange">
              <Clock3 size={21} />
            </div>
            <div>
              <span>In progress</span>
              <strong>{pendingCount}</strong>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-icon green">
              <CheckCircle2 size={21} />
            </div>
            <div>
              <span>Completed</span>
              <strong>{completedCount}</strong>
            </div>
          </article>

        </section>

        {/* Progress */}
        <section className="progress-card">

          <div className="progress-heading">
            <div>
              <h3>Daily progress</h3>
              <p>Keep going, you're doing great!</p>
            </div>

            <strong>{progress}%</strong>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="progress-caption">
            {completedCount} of {tasks.length} tasks completed
          </p>

        </section>

        {/* Task list */}
        <section className="tasks-section">

          <div className="tasks-heading">
            <div>
              <h2>Task list</h2>
              <p>Manage your daily activities</p>
            </div>

            {completedCount > 0 && (
              <button
                className="text-button"
                onClick={handleClearCompleted}
              >
                Clear completed
              </button>
            )}
          </div>

          {/* Add task */}
          <form
            className="add-task-form"
            onSubmit={handleAddTask}
          >
            <Plus size={20} />

            <input
              type="text"
              placeholder="What do you need to do?"
              value={newTask}
              onChange={(event) =>
                setNewTask(event.target.value)
              }
            />

            <button
              className="primary-button"
              disabled={submitting || !newTask.trim()}
            >
              Add task
            </button>
          </form>

          {/* Filters and search */}
          <div className="task-toolbar">

            <div className="filter-tabs">
              {['all', 'pending', 'completed'].map((item) => (
                <button
                  key={item}
                  className={filter === item ? 'selected' : ''}
                  onClick={() => setFilter(item)}
                >
                  {item === 'pending'
                    ? 'In progress'
                    : item.charAt(0).toUpperCase() + item.slice(1)}
                </button>
              ))}
            </div>

            <div className="search-box">
              <Search size={17} />

              <input
                type="search"
                placeholder="Search tasks"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />
            </div>

          </div>

          {/* Task items */}
          <div className="task-list">

            {filteredTasks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <ClipboardList size={30} />
                </div>

                <h3>No tasks found</h3>

                <p>
                  {tasks.length === 0
                    ? 'Add your first task to get started.'
                    : 'Try changing your filter or search.'}
                </p>
              </div>
            ) : (
              filteredTasks.map((task) => (
                <article
                  className={`task-row ${
                    task.is_completed ? 'task-completed' : ''
                  }`}
                  key={task._id || task.task}
                >

                  <button
                    className="complete-button"
                    onClick={() => handleToggleTask(task)}
                    title={
                      task.is_completed
                        ? 'Mark as pending'
                        : 'Mark as completed'
                    }
                  >
                    {task.is_completed ? (
                      <CheckCircle2 size={21} />
                    ) : (
                      <Circle size={21} />
                    )}
                  </button>

                  {editingId === task._id ? (
                    <form
                      className="edit-task-form"
                      onSubmit={(event) => {
                        event.preventDefault()
                        handleSaveEdit(task)
                      }}
                    >
                      <input
                        value={editingText}
                        onChange={(event) =>
                          setEditingText(event.target.value)
                        }
                        autoFocus
                      />

                      <button type="submit" title="Save">
                        <Check size={18} />
                      </button>

                      <button
                        type="button"
                        title="Cancel"
                        onClick={() => {
                          setEditingId(null)
                          setEditingText('')
                        }}
                      >
                        <X size={18} />
                      </button>
                    </form>
                  ) : (
                    <span className="task-title">
                      {task.task}
                    </span>
                  )}

                  {editingId !== task._id && (
                    <div className="task-actions">

                      <button
                        className="icon-button"
                        title="Edit task"
                        onClick={() => {
                          setEditingId(task._id)
                          setEditingText(task.task)
                        }}
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        className="icon-button delete-button"
                        title="Delete task"
                        onClick={() => handleDeleteTask(task._id)}
                      >
                        <Trash2 size={17} />
                      </button>

                    </div>
                  )}

                </article>
              ))
            )}

          </div>
        </section>

        <footer className="app-footer">
          <span>Taskify</span>
          <span>Stay organized. Stay focused.</span>
        </footer>

      </section>
    </main>
  )
}

export default App
