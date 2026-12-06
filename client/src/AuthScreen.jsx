import { useState } from 'react'
import { apiRequest } from './api.js'
import './AuthScreen.css'

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    setError('')
    setNotice('')
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    const body = {
      email: formData.get('email').trim(),
      password: formData.get('password'),
    }

    try {
      if (mode === 'register') {
        await apiRequest('/api/auth/register', {
          method: 'POST',
          body: {
            ...body,
            name: formData.get('name').trim(),
            ...(formData.get('adminSecret')
              ? { adminSecret: formData.get('adminSecret') }
              : {}),
          },
        })
        setMode('login')
        setNotice('Account created. Sign in to continue.')
        form.reset()
        return
      }

      const session = await apiRequest('/api/auth/login', { method: 'POST', body })
      onAuthenticated(session)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  const changeMode = () => {
    setMode(mode === 'login' ? 'register' : 'login')
    setError('')
    setNotice('')
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark">S</div>
          <span>Student Admin</span>
        </div>
        <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="auth-description">
          {mode === 'login'
            ? 'Sign in to manage student records.'
            : 'Register as a student or use an admin setup key.'}
        </p>

        <form className="auth-form" onSubmit={submit}>
          {mode === 'register' && (
            <label>
              Name
              <input name="name" autoComplete="name" required maxLength="100" />
            </label>
          )}
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required maxLength="254" />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength="8"
              maxLength="72"
              required
            />
          </label>
          {mode === 'register' && (
            <label>
              Admin setup key <span className="optional-label">(optional)</span>
              <input name="adminSecret" type="password" autoComplete="off" />
            </label>
          )}
          {notice && <p className="auth-notice" role="status">{notice}</p>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'login' ? 'New here?' : 'Already registered?'}
          <button type="button" onClick={changeMode}>
            {mode === 'login' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </section>
    </main>
  )
}

export default AuthScreen
