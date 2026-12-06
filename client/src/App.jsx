import { useEffect, useState } from 'react'
import AuthScreen from './AuthScreen.jsx'
import { apiRequest, clearSession, loadSession, saveSession } from './api.js'
import './App.css'

const pageSize = 10
const emptyFilters = { city: '', department: '', marksGreaterThan: '', ageFrom: '', ageTo: '' }
const studentFields = ['name', 'email', 'age', 'marks', 'city', 'department']

function Sidebar({ activePage, onNavigate, onLogout }) {
  const [academicsOpen, setAcademicsOpen] = useState(true)
  const [examOpen, setExamOpen] = useState(true)
  const academicItems = [
    ['Classes', '▤'],
    ['Teachers', '♙'],
    ['Students', '▦'],
    ['Subjects', '▧'],
  ]
  const examItems = [
    ['Notice', '▣'],
    ['Time Table', '◷'],
  ]

  const renderLinks = (items) => items.map(([name, icon]) => (
    <button
      key={name}
      className={`nav-link ${activePage === name ? 'selected' : ''}`}
      onClick={() => onNavigate(name)}
    >
      <span className="nav-icon">{icon}</span>{name}
    </button>
  ))

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">S</div>
        <span>Student Admin</span>
      </div>
      <nav className="navigation" aria-label="Main navigation">
        <button
          className={`nav-link ${activePage === 'Dashboard' ? 'selected' : ''}`}
          onClick={() => onNavigate('Dashboard')}
        >
          <span className="nav-icon">⌂</span>Dashboard
        </button>
        <button className="nav-group" aria-expanded={academicsOpen} onClick={() => setAcademicsOpen(!academicsOpen)}>
          Academics <span className={`chevron ${academicsOpen ? 'up' : ''}`} />
        </button>
        {academicsOpen && <div className="nav-children">{renderLinks(academicItems)}</div>}
        <button className="nav-group" aria-expanded={examOpen} onClick={() => setExamOpen(!examOpen)}>
          Exam Center <span className={`chevron ${examOpen ? 'up' : ''}`} />
        </button>
        {examOpen && <div className="nav-children">{renderLinks(examItems)}</div>}
      </nav>
      <button className="nav-link logout" onClick={onLogout}>
        <span className="nav-icon">↪</span>Logout
      </button>
    </aside>
  )
}

function StudentForm({ student, error, saving, onClose, onSubmit }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="student-form-title">
        <div className="modal-header">
          <div>
            <h2 id="student-form-title">{student ? 'Edit student' : 'Add a student'}</h2>
            <p>Enter the student's details below.</p>
          </div>
          <button className="close-button" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="form-grid">
            <label>Name<input name="name" required maxLength="100" defaultValue={student?.name} /></label>
            <label>Email<input name="email" type="email" required maxLength="254" defaultValue={student?.email} /></label>
            <label>Age<input name="age" type="number" min="1" max="120" required defaultValue={student?.age} /></label>
            <label>Marks<input name="marks" type="number" min="0" max="100" required defaultValue={student?.marks} /></label>
            <label>City<input name="city" required maxLength="100" defaultValue={student?.city} /></label>
            <label>Department<input name="department" required maxLength="100" defaultValue={student?.department} /></label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
            <button className="button button-primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : student ? 'Save changes' : 'Add student'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function BulkForm({ error, text, saving, onClose, onTextChange, onSubmit }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="modal bulk-modal" role="dialog" aria-modal="true" aria-labelledby="bulk-form-title">
        <div className="modal-header">
          <div>
            <h2 id="bulk-form-title">Add multiple students</h2>
            <p>Enter one student per line, separated by commas.</p>
          </div>
          <button className="close-button" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit}>
          <p className="bulk-hint">Name, email, age, marks, city, department</p>
          <textarea
            rows="5"
            required
            value={text}
            onChange={(event) => onTextChange(event.target.value)}
            placeholder={'Alex Smith, alex@example.com, 20, 85, London, Science'}
          />
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
            <button className="button button-primary" type="submit" disabled={saving}>
              {saving ? 'Adding...' : 'Add students'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function App() {
  const [session, setSession] = useState(loadSession)
  const [activePage, setActivePage] = useState('Students')
  const [students, setStudents] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 })
  const [pageNumber, setPageNumber] = useState(1)
  const [search, setSearch] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState(emptyFilters)
  const [activeFilters, setActiveFilters] = useState(emptyFilters)
  const [sortOrder, setSortOrder] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [editingStudent, setEditingStudent] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [showBulkForm, setShowBulkForm] = useState(false)
  const [formError, setFormError] = useState('')
  const [bulkText, setBulkText] = useState('')
  const [saving, setSaving] = useState(false)

  const logout = () => {
    clearSession()
    setSession(null)
    setStudents([])
    setLoadError('')
  }

  const finishLogin = (newSession) => {
    saveSession(newSession)
    setSession(newSession)
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSearchQuery(search.trim())
      setPageNumber(1)
    }, 300)
    return () => window.clearTimeout(timeout)
  }, [search])

  useEffect(() => {
    if (!session?.token) return undefined

    let cancelled = false
    const controller = new AbortController()
    const loadStudents = async () => {
      setLoading(true)
      setLoadError('')
      const params = new URLSearchParams({
        page: String(pageNumber),
        limit: String(pageSize),
      })
      if (searchQuery) params.set('search', searchQuery)
      if (sortOrder) {
        params.set('sort', 'marks')
        params.set('order', sortOrder)
      }
      for (const [field, value] of Object.entries(activeFilters)) {
        if (value) params.set(field, value)
      }

      try {
        const result = await apiRequest(`/api/students?${params}`, {
          token: session.token,
          signal: controller.signal,
        })
        if (!cancelled) {
          setStudents(result.data)
          setPagination(result.pagination)
        }
      } catch (error) {
        if (!cancelled && error.status === 401) {
          logout()
        } else if (!cancelled) {
          setLoadError(error.message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadStudents()
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [session, pageNumber, searchQuery, activeFilters, sortOrder, refreshKey])

  const closeForms = () => {
    setShowForm(false)
    setShowBulkForm(false)
    setEditingStudent(null)
    setFormError('')
    setBulkText('')
  }

  const openNewForm = () => {
    setEditingStudent(null)
    setFormError('')
    setShowForm(true)
  }

  const handleStudentSubmit = async (event) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const body = Object.fromEntries(studentFields.map((field) => [field, formData.get(field).trim()]))
    body.age = Number(body.age)
    body.marks = Number(body.marks)
    setSaving(true)
    setFormError('')

    try {
      await apiRequest(
        editingStudent ? `/api/students/${editingStudent._id}` : '/api/students',
        {
          method: editingStudent ? 'PUT' : 'POST',
          token: session.token,
          body,
        },
      )
      setShowForm(false)
      setEditingStudent(null)
      if (!editingStudent) setPageNumber(1)
      setRefreshKey((value) => value + 1)
    } catch (error) {
      if (error.status === 401) logout()
      else setFormError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleBulkSubmit = async (event) => {
    event.preventDefault()
    const rows = bulkText
      .split('\n')
      .map((row) => row.split(',').map((value) => value.trim()))
      .filter((row) => row.some(Boolean))

    const validRows = rows.filter((row) => {
      if (row.length !== 6 || !row.every(Boolean)) return false
      const age = Number(row[2])
      const marks = Number(row[3])
      return Number.isInteger(age) && age >= 1 && age <= 120 &&
        Number.isFinite(marks) && marks >= 0 && marks <= 100 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row[1])
    })

    if (!rows.length || rows.length > 50 || validRows.length !== rows.length) {
      setFormError('Add 1 to 50 valid rows: name, email, age, marks, city, department.')
      return
    }

    setSaving(true)
    setFormError('')
    let added = 0
    try {
      for (const row of validRows) {
        const [name, email, age, marks, city, department] = row
        await apiRequest('/api/students', {
          method: 'POST',
          token: session.token,
          body: { name, email, age: Number(age), marks: Number(marks), city, department },
        })
        added += 1
      }
      setBulkText('')
      setShowBulkForm(false)
      setPageNumber(1)
      setRefreshKey((value) => value + 1)
    } catch (error) {
      if (error.status === 401) logout()
      else setFormError(added ? `Added ${added} students. Stopped: ${error.message}` : error.message)
      setRefreshKey((value) => value + 1)
    } finally {
      setSaving(false)
    }
  }

  const applyFilters = (event) => {
    event.preventDefault()
    setActiveFilters({ ...filters })
    setPageNumber(1)
  }

  const clearFilters = () => {
    setFilters(emptyFilters)
    setActiveFilters(emptyFilters)
    setPageNumber(1)
  }

  if (!session) return <AuthScreen onAuthenticated={finishLogin} />

  return (
    <div className="dashboard">
      <Sidebar activePage={activePage} onNavigate={setActivePage} onLogout={logout} />
      <main className="main-content">
        <header className="page-title">
          <div>
            <span className="mobile-menu-label">Academics /</span>
            <span>{activePage}</span>
          </div>
          <div className="user-menu">
            <span className="user-name">{session.user.name}</span>
            <span className="role-badge">{session.user.role}</span>
            <button className="button button-quiet header-logout" onClick={logout}>Logout</button>
          </div>
        </header>

        {activePage === 'Students' ? (
          <section className="student-panel">
            <div className="toolbar">
              <label className="search-box">
                <span className="search-icon">⌕</span>
                <input
                  type="search"
                  aria-label="Search students"
                  placeholder="Search students..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <div className="toolbar-actions">
                <button className="button button-quiet" onClick={() => setShowFilters(!showFilters)}>
                  Filters
                </button>
                <label className="sort-control">
                  <span>Marks</span>
                  <select
                    aria-label="Sort by marks"
                    value={sortOrder}
                    onChange={(event) => {
                      setSortOrder(event.target.value)
                      setPageNumber(1)
                    }}
                  >
                    <option value="">Default</option>
                    <option value="asc">Low to high</option>
                    <option value="desc">High to low</option>
                  </select>
                </label>
                <button className="button button-outline" onClick={() => {
                  setFormError('')
                  setShowBulkForm(true)
                }}>
                  <span>＋</span> Add Multiple
                </button>
                <button className="button button-primary" onClick={openNewForm}>
                  <span>＋</span> Add Student
                </button>
              </div>
            </div>

            {showFilters && (
              <form className="filter-panel" onSubmit={applyFilters}>
                <label>City<input value={filters.city} onChange={(event) => setFilters({ ...filters, city: event.target.value })} /></label>
                <label>Department<input value={filters.department} onChange={(event) => setFilters({ ...filters, department: event.target.value })} /></label>
                <label>Marks above<input type="number" value={filters.marksGreaterThan} onChange={(event) => setFilters({ ...filters, marksGreaterThan: event.target.value })} /></label>
                <label>Age from<input type="number" min="1" max="120" value={filters.ageFrom} onChange={(event) => setFilters({ ...filters, ageFrom: event.target.value })} /></label>
                <label>Age to<input type="number" min="1" max="120" value={filters.ageTo} onChange={(event) => setFilters({ ...filters, ageTo: event.target.value })} /></label>
                <div className="filter-actions">
                  <button type="button" className="button button-quiet" onClick={clearFilters}>Clear</button>
                  <button className="button button-primary" type="submit">Apply filters</button>
                </div>
              </form>
            )}

            {loadError && <p className="page-error" role="alert">{loadError}</p>}
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th className="number-column">Sl. no</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Age</th>
                    <th>Marks</th>
                    <th>City</th>
                    <th>Department</th>
                    <th className="actions-column">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={8} className="empty-state">Loading students...</td></tr>
                  ) : students.length ? students.map((student, index) => (
                    <tr key={student._id}>
                      <td>{(pageNumber - 1) * pageSize + index + 1}</td>
                      <td className="student-name">{student.name}</td>
                      <td>{student.email}</td>
                      <td>{student.age}</td>
                      <td><span className="marks-badge">{student.marks}</span></td>
                      <td>{student.city}</td>
                      <td>{student.department}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            className="icon-button edit-button"
                            aria-label={`Edit ${student.name}`}
                            title={`Edit ${student.name}`}
                            onClick={() => {
                              setEditingStudent(student)
                              setFormError('')
                              setShowForm(true)
                            }}
                          >
                            Edit
                          </button>
                          <button
                            className="icon-button delete-button"
                            aria-label={`Delete ${student.name}`}
                            title={`Delete ${student.name}`}
                            onClick={async () => {
                              if (!window.confirm(`Delete ${student.name}?`)) return
                              try {
                                await apiRequest(`/api/students/${student._id}`, {
                                  method: 'DELETE',
                                  token: session.token,
                                })
                                if (students.length === 1 && pageNumber > 1) {
                                  setPageNumber(pageNumber - 1)
                                }
                                setRefreshKey((value) => value + 1)
                              } catch (error) {
                                if (error.status === 401) logout()
                                else setLoadError(error.message)
                              }
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={8} className="empty-state">No students found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>{pagination.total} students</span>
              <div className="pagination">
                <button
                  className="button button-quiet"
                  disabled={pageNumber <= 1 || loading}
                  onClick={() => setPageNumber(pageNumber - 1)}
                >
                  Previous
                </button>
                <span>Page {pagination.page} of {Math.max(pagination.totalPages, 1)}</span>
                <button
                  className="button button-quiet"
                  disabled={pageNumber >= pagination.totalPages || loading}
                  onClick={() => setPageNumber(pageNumber + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="placeholder-panel">
            <div className="placeholder-icon">▦</div>
            <h1>{activePage}</h1>
            <p>This section will be available soon.</p>
            <button className="button button-primary" onClick={() => setActivePage('Students')}>
              Go to Students
            </button>
          </section>
        )}
      </main>

      {showForm && (
        <StudentForm
          student={editingStudent}
          error={formError}
          saving={saving}
          onClose={closeForms}
          onSubmit={handleStudentSubmit}
        />
      )}
      {showBulkForm && (
        <BulkForm
          error={formError}
          text={bulkText}
          saving={saving}
          onClose={closeForms}
          onTextChange={setBulkText}
          onSubmit={handleBulkSubmit}
        />
      )}
    </div>
  )
}

export default App
