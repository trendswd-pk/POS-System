import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUsers, setCurrentUser, getCurrentUser, getSettings, getSettingsSync, subscribeSettings } from '../utils/storage'
import { comparePassword } from '../utils/password'
import '../App.css'

function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [brandName, setBrandName] = useState(getSettingsSync().brandName)
  const [tagline, setTagline] = useState(getSettingsSync().tagline)
  const navigate = useNavigate()

  useEffect(() => {
    const currentUser = getCurrentUser()
    if (currentUser) {
      navigate('/')
    }
  }, [navigate])

  useEffect(() => {
    getSettings().then((settings) => {
      setBrandName(settings.brandName)
      setTagline(settings.tagline)
    })
    return subscribeSettings((settings) => {
      setBrandName(settings.brandName)
      setTagline(settings.tagline)
    })
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!username || !password) {
      setError('Please enter both username and password')
      return
    }

    try {
      const users = await getUsers()
      const user = users.find(u => u.username === username)

      if (!user) {
        setError('Invalid username or password')
        return
      }

      const isHashed = user.password && (user.password.startsWith('$2a$') || user.password.startsWith('$2b$'))

      let passwordMatch = false
      if (isHashed) {
        passwordMatch = await comparePassword(password, user.password)
      } else {
        passwordMatch = user.password === password
      }

      if (passwordMatch) {
        const { password: _, ...userWithoutPassword } = user
        setCurrentUser(userWithoutPassword)
        navigate('/')
      } else {
        setError('Invalid username or password')
      }
    } catch (err) {
      console.error('Login error:', err)
      setError('Error connecting to database. Please try again.')
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>{brandName}</h1>
        <p className="login-subtitle">{tagline || 'Please login to continue'}</p>

        <form onSubmit={handleSubmit}>
          {error && <div className="login-error">{error}</div>}

          <div className="form-group">
            <label className="form-label">Username *</label>
            <input
              type="text"
              className="form-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
              autoFocus
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password *</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
            />
          </div>

          <div style={{ marginTop: '1.5rem' }}>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Login
            </button>
          </div>
        </form>

        <div className="login-note">
          <strong>Note:</strong> Please contact your administrator to get login credentials.
        </div>
      </div>
    </div>
  )
}

export default Login
