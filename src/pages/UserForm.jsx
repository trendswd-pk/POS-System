import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getUsers, saveUsers, defaultPermissions, getCurrentUser } from '../utils/storage'
import { hashPassword } from '../utils/password'
import '../App.css'

const permissionLabels = {
  items: 'Items Management',
  stockPurchase: 'Stock Purchase',
  stockReturn: 'Stock Return',
  sale: 'Sale',
  saleReturn: 'Sale Return',
  closingStock: 'Closing Stock',
  users: 'Users Management',
}

function UserForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEditing = Boolean(id)

  const [users, setUsers] = useState([])
  const [editingUser, setEditingUser] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    fullName: '',
    permissions: { ...defaultPermissions }
  })

  useEffect(() => {
    let cancelled = false
    setCurrentUser(getCurrentUser())

    const load = async () => {
      const loadedUsers = await getUsers()
      if (cancelled) return
      setUsers(loadedUsers)

      if (isEditing) {
        const found = loadedUsers.find(u => u.id === id)
        if (!found) {
          navigate('/users', { replace: true })
          return
        }
        setEditingUser(found)
        setFormData({
          username: found.username,
          password: '', // Don't show password
          fullName: found.fullName,
          permissions: { ...found.permissions } // Always load user's permissions, but only admin can edit them
        })
      }
      setLoading(false)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [id])

  const isAdmin = currentUser && currentUser.username === 'admin'

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.username || !formData.fullName || (!isEditing && !formData.password)) {
      alert('Please fill all required fields')
      return
    }

    // Check if username already exists (for new users)
    if (!editingUser) {
      const existingUser = users.find(u => u.username === formData.username)
      if (existingUser) {
        alert('Username already exists. Please choose a different username.')
        return
      }
    } else {
      // For editing, check if username exists for other users
      const existingUser = users.find(u => u.username === formData.username && u.id !== editingUser.id)
      if (existingUser) {
        alert('Username already exists. Please choose a different username.')
        return
      }
    }

    // Hash password before saving (blank on edit = keep existing)
    let hashedPassword
    if (editingUser && !formData.password) {
      hashedPassword = editingUser.password
    } else {
      hashedPassword = await hashPassword(formData.password)
    }

    const newUser = {
      id: editingUser ? editingUser.id : Date.now().toString(),
      username: formData.username,
      password: hashedPassword,
      fullName: formData.fullName,
      // Only admin can change permissions, otherwise keep existing permissions
      permissions: isAdmin ? formData.permissions : (editingUser ? editingUser.permissions : formData.permissions),
      createdAt: editingUser ? editingUser.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    let updatedUsers
    if (editingUser) {
      updatedUsers = users.map(user =>
        user.id === editingUser.id ? newUser : user
      )
    } else {
      updatedUsers = [...users, newUser]
    }

    await saveUsers(updatedUsers)
    navigate('/users')
  }

  const handleCancel = () => {
    navigate('/users')
  }

  const handlePermissionChange = (permission) => {
    setFormData({
      ...formData,
      permissions: {
        ...formData.permissions,
        [permission]: !formData.permissions[permission]
      }
    })
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">{isEditing ? 'Edit User' : 'Add New User'}</h1>
      </div>

      {loading ? (
        <div className="empty-state">
          <p>Loading...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username *</label>
            <input
              type="text"
              className="form-input"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">
              Password {editingUser ? '(leave blank to keep current)' : '*'}
            </label>
            <input
              type="password"
              className="form-input"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required={!editingUser}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-input"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">
              Permissions
              {currentUser && currentUser.username !== 'admin' && (
                <span style={{ color: '#6b7280', fontSize: '0.875rem', marginLeft: '0.5rem' }}>
                  (Only admin can edit permissions)
                </span>
              )}
            </label>
            <div
              className="permissions-grid"
              style={{
                opacity: currentUser && currentUser.username !== 'admin' ? 0.6 : 1,
                pointerEvents: currentUser && currentUser.username !== 'admin' ? 'none' : 'auto'
              }}
            >
              {Object.entries(permissionLabels).map(([key, label]) => (
                <label
                  key={key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    cursor: currentUser && currentUser.username === 'admin' ? 'pointer' : 'not-allowed',
                    padding: '0.5rem',
                    borderRadius: '4px',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    if (currentUser && currentUser.username === 'admin') {
                      e.currentTarget.style.backgroundColor = '#f9fafb'
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={formData.permissions[key]}
                    onChange={() => handlePermissionChange(key)}
                    disabled={currentUser && currentUser.username !== 'admin'}
                    style={{
                      width: '18px',
                      height: '18px',
                      cursor: currentUser && currentUser.username === 'admin' ? 'pointer' : 'not-allowed'
                    }}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={handleCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {editingUser ? 'Update' : 'Add'} User
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default UserForm
