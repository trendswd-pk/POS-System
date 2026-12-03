import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Link, useLocation, useNavigate, Navigate } from 'react-router-dom'
import Items from './pages/Items'
import StockPurchase from './pages/StockPurchase'
import StockPurchaseForm from './pages/StockPurchaseForm'
import StockPurchaseView from './pages/StockPurchaseView'
import StockReturn from './pages/StockReturn'
import StockReturnForm from './pages/StockReturnForm'
import StockReturnView from './pages/StockReturnView'
import Sale from './pages/Sale'
import SaleForm from './pages/SaleForm'
import SaleView from './pages/SaleView'
import SaleReturn from './pages/SaleReturn'
import SaleReturnForm from './pages/SaleReturnForm'
import SaleReturnView from './pages/SaleReturnView'
import ClosingStock from './pages/ClosingStock'
import Reports from './pages/Reports'
import Users from './pages/Users'
import ItemForm from './pages/ItemForm'
import ItemMovement from './pages/ItemMovement'
import Categories from './pages/Categories'
import CategoryForm from './pages/CategoryForm'
import UserForm from './pages/UserForm'
import Settings from './pages/Settings'
import Login from './pages/Login'
import { getCurrentUser, setCurrentUser, getSettings, getSettingsSync, subscribeSettings, repairItemDocumentLinks } from './utils/storage'
import './App.css'

function Navigation() {
  const location = useLocation()
  const navigate = useNavigate()
  const [currentUser, setCurrentUserState] = useState(getCurrentUser())
  const [menuOpen, setMenuOpen] = useState(false)
  const [brandName, setBrandName] = useState(getSettingsSync().brandName)

  useEffect(() => {
    setCurrentUserState(getCurrentUser())
    setMenuOpen(false)
  }, [location])

  useEffect(() => {
    getSettings().then((settings) => {
      setBrandName(settings.brandName)
      document.title = settings.brandName
    })
    return subscribeSettings((settings) => {
      setBrandName(settings.brandName)
      document.title = settings.brandName
    })
  }, [])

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
    { path: '/reports', label: 'Reports', icon: '📈' },
    { path: '/users', label: 'Users', icon: '👥' },
    { path: '/settings', label: 'Settings', icon: '⚙️' },
  ]

  const isNavActive = (path) => {
    if (path === '/') {
      return (
        location.pathname === '/' ||
        location.pathname.startsWith('/items/') ||
        location.pathname.startsWith('/categories')
      )
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`)
  }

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
              {brandName}
            </Link>
          </div>

          {currentUser && (
            <div className="nav-bar-user">
              <span className="nav-username">{currentUser.username}</span>
            </div>
          )}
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
                className={`nav-link ${isNavActive(item.path) ? 'active' : ''}`}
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
  useEffect(() => {
    // One-time: re-link bills if older item saves regenerated UUIDs
    repairItemDocumentLinks().catch((error) => {
      console.error('Item link repair failed:', error)
    })
  }, [])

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
        <Route path="/items/new" element={
          <ProtectedRoute>
            <Layout>
              <ItemForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/items/:id/edit" element={
          <ProtectedRoute>
            <Layout>
              <ItemForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/items/:id/movement" element={
          <ProtectedRoute>
            <Layout>
              <ItemMovement />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/categories" element={
          <ProtectedRoute>
            <Layout>
              <Categories />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/categories/new" element={
          <ProtectedRoute>
            <Layout>
              <CategoryForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/categories/:id/edit" element={
          <ProtectedRoute>
            <Layout>
              <CategoryForm />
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
        <Route path="/stock-purchase/new" element={
          <ProtectedRoute>
            <Layout>
              <StockPurchaseForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/stock-purchase/:id/edit" element={
          <ProtectedRoute>
            <Layout>
              <StockPurchaseForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/stock-purchase/:id" element={
          <ProtectedRoute>
            <Layout>
              <StockPurchaseView />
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
        <Route path="/stock-return/new" element={
          <ProtectedRoute>
            <Layout>
              <StockReturnForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/stock-return/:id/edit" element={
          <ProtectedRoute>
            <Layout>
              <StockReturnForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/stock-return/:id" element={
          <ProtectedRoute>
            <Layout>
              <StockReturnView />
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
        <Route path="/sale/new" element={
          <ProtectedRoute>
            <Layout>
              <SaleForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/sale/:id/edit" element={
          <ProtectedRoute>
            <Layout>
              <SaleForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/sale/:id" element={
          <ProtectedRoute>
            <Layout>
              <SaleView />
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
        <Route path="/sale-return/new" element={
          <ProtectedRoute>
            <Layout>
              <SaleReturnForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/sale-return/:id/edit" element={
          <ProtectedRoute>
            <Layout>
              <SaleReturnForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/sale-return/:id" element={
          <ProtectedRoute>
            <Layout>
              <SaleReturnView />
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
        <Route path="/reports" element={
          <ProtectedRoute>
            <Layout>
              <Reports />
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
        <Route path="/users/new" element={
          <ProtectedRoute>
            <Layout>
              <UserForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/users/:id/edit" element={
          <ProtectedRoute>
            <Layout>
              <UserForm />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/settings" element={
          <ProtectedRoute>
            <Layout>
              <Settings />
            </Layout>
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  )
}

export default App

