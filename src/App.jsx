import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Link, useLocation, useNavigate, Navigate } from 'react-router-dom'
import Items from './pages/Items'
import StockPurchase from './pages/StockPurchase'
import StockReturn from './pages/StockReturn'
import Sale from './pages/Sale'
import SaleReturn from './pages/SaleReturn'
import ClosingStock from './pages/ClosingStock'
import Users from './pages/Users'
import Login from './pages/Login'
import { getCurrentUser, setCurrentUser } from './utils/storage'
import './App.css'

function Navigation() {
  const location = useLocation()
  const navigate = useNavigate()
  const [currentUser, setCurrentUserState] = useState(getCurrentUser())
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setCurrentUserState(getCurrentUser())
    setMenuOpen(false)
  }, [location])

  useEffect(() => {
    if (!menuOpen) return

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }

    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      setMenuOpen(false)
      setCurrentUser(null)
      setCurrentUserState(null)
      navigate('/login')
    }
  }

  const navItems = [
    { path: '/sale', label: 'Sale', icon: '💰' },
    { path: '/sale-return', label: 'Sale Return', icon: '🔄' },
    { path: '/stock-purchase', label: 'Stock Purchase', icon: '🛒' },
    { path: '/stock-return', label: 'Stock Return', icon: '↩️' },
    { path: '/', label: 'Items', icon: '📦' },
    { path: '/closing-stock', label: 'Closing Stock', icon: '📊' },
    { path: '/users', label: 'Users', icon: '👥' },
  ]

  return (
    <>
      <nav className="navbar">
        <div className="nav-container">
          <div className="nav-brand-group">
            <button
              type="button"
              className="nav-toggler"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="nav-offcanvas"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className={`nav-toggler-icon ${menuOpen ? 'open' : ''}`} />
            </button>
            <Link to="/" className="nav-title" onClick={() => setMenuOpen(false)}>
              POS System
            </Link>
          </div>

          <div className="nav-desktop">
            <div className="nav-links">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                >
                  <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                  <span className="nav-link-label">{item.label}</span>
                </Link>
              ))}
            </div>

            {currentUser && (
              <div className="nav-user">
                <span className="nav-username">{currentUser.username}</span>
                <button type="button" className="nav-logout-btn" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      <div
        className={`nav-backdrop ${menuOpen ? 'show' : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />

      <aside
        id="nav-offcanvas"
        className={`nav-offcanvas ${menuOpen ? 'show' : ''}`}
        aria-hidden={!menuOpen}
      >
        <div className="nav-offcanvas-header">
          <span className="nav-offcanvas-title">Menu</span>
          <button
            type="button"
            className="nav-offcanvas-close"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            ×
          </button>
        </div>

        <div className="nav-offcanvas-body">
          <div className="nav-links nav-links-mobile">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                <span className="nav-link-label">{item.label}</span>
              </Link>
            ))}
          </div>

          {currentUser && (
            <div className="nav-offcanvas-footer">
              <div className="nav-user-mobile">
                <span className="nav-user-avatar" aria-hidden="true">
                  {currentUser.username?.charAt(0)?.toUpperCase() || 'U'}
                </span>
                <div>
                  <div className="nav-username">{currentUser.username}</div>
                  <div className="nav-user-role">Signed in</div>
                </div>
              </div>
              <button type="button" className="nav-logout-btn nav-logout-btn-block" onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}

function ProtectedRoute({ children }) {
  const currentUser = getCurrentUser()
  
  if (!currentUser) {
    return <Navigate to="/login" replace />
  }
  
  return children
}

function Layout({ children }) {
  return (
    <div className="app">
      <Navigation />
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={
          <ProtectedRoute>
            <Layout>
              <Items />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/stock-purchase" element={
          <ProtectedRoute>
            <Layout>
              <StockPurchase />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/stock-return" element={
          <ProtectedRoute>
            <Layout>
              <StockReturn />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/sale" element={
          <ProtectedRoute>
            <Layout>
              <Sale />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/sale-return" element={
          <ProtectedRoute>
            <Layout>
              <SaleReturn />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/closing-stock" element={
          <ProtectedRoute>
            <Layout>
              <ClosingStock />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/users" element={
          <ProtectedRoute>
            <Layout>
              <Users />
            </Layout>
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  )
}

export default App

