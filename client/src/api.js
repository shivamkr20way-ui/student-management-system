const apiBaseUrl = import.meta.env?.VITE_API_URL?.replace(/\/$/, '') ?? ''
const sessionKey = 'student-management-session'

export const loadSession = () => {
  const savedSession = sessionStorage.getItem(sessionKey)
  if (!savedSession) return null

  try {
    const session = JSON.parse(savedSession)
    if (session?.token && session?.user?.role) return session
  } catch (error) {
    console.error('Could not restore the saved login session.', error)
  }

  sessionStorage.removeItem(sessionKey)
  return null
}

export const saveSession = (session) => {
  sessionStorage.setItem(sessionKey, JSON.stringify(session))
}

export const clearSession = () => {
  sessionStorage.removeItem(sessionKey)
}

export const apiRequest = async (endpoint, { token, method = 'GET', body, signal } = {}) => {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${apiBaseUrl}${endpoint}`, {
      method,
      headers,
      signal,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  } catch (error) {
    throw new Error('Could not connect to the server. Check that the backend is running.', {
      cause: error,
    })
  }

  const responseText = await response.text()
  let data = null
  if (responseText) {
    try {
      data = JSON.parse(responseText)
    } catch (error) {
      throw new Error('The server returned an invalid response.', { cause: error })
    }
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed with status ${response.status}`)
    error.status = response.status
    throw error
  }

  return data
}
