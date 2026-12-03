import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUsers, saveUsers, getCurrentUser } from '../utils/storage'
import '../App.css'

function Users() {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [currentUser, setCurrentUser] = useState(null)

  useEffect(() => {
    const user = getCurrentUser()
    setCurrentUser(user)
    loadUsers()
  }, [])

  const loadUsers = async () => {
    const loadedUsers = await getUsers()
    setUsers(loadedUsers)
  }

  const handleEdit = (user) => {
    navigate(`/users/${user.id}/edit`)
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      const updatedUsers = users.filter(user => user.id !== id)
      await saveUsers(updatedUsers)
      setUsers(updatedUsers)
    }
  }

  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase()
    return (
      user.username.toLowerCase().includes(searchLower) ||
      user.fullName.toLowerCase().includes(searchLower)
    )
  })

  const permissionLabels = {
    items: 'Items Management',
    stockPurchase: 'Stock Purchase',
    stockReturn: 'Stock Return',
    sale: 'Sale',
    saleReturn: 'Sale Return',
    closingStock: 'Closing Stock',
    users: 'Users Management',
  }

  const isAdmin = currentUser && currentUser.username === 'admin'

  return (
    <div className="page-container">
      {!isAdmin && (
        <div className="alert-banner">
          <span style={{ fontSize: '1.2rem' }}>🔒</span>
          <span>You have read-only access. Only admin can edit users.</span>
        </div>
      )}
      <div className="page-header">
        <h1 className="page-title"><span className="title-full">User Management</span><span className="title-short">Users</span></h1>
        {currentUser && currentUser.username === 'admin' && (
          <div className="page-toolbar">
            <div className="search-field">
              <input
                type="text"
                className="form-input"
                placeholder="Search by username or name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="search-clear"
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
            <button
              type="button"
              className="btn btn-primary btn-icon-responsive"
              onClick={() => navigate('/users/new')}
              title="Add User"
              aria-label="Add User"
            >
              <span className="btn-icon" aria-hidden="true">➕</span>
              <span className="btn-label">Add User</span>
            </button>
          </div>
        )}
        {currentUser && currentUser.username !== 'admin' && (
          <div className="page-toolbar">
            <div className="search-field">
              <input
                type="text"
                className="form-input"
                placeholder="Search by username or name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="search-clear"
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {users.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">👥</div>
          <p>No users found. Add your first user to get started.</p>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <p>No users found matching your search.</p>
        </div>
      ) : (
        <div className="table-container">
          <table
            className="table table-cards"
            style={{ 
              opacity: currentUser && currentUser.username !== 'admin' ? 0.7 : 1,
              pointerEvents: currentUser && currentUser.username !== 'admin' ? 'none' : 'auto'
            }}
          >
            <thead>
              <tr>
                <th>Username</th>
                <th>Full Name</th>
                <th>Permissions</th>
                <th>Created At</th>
                {currentUser && currentUser.username === 'admin' && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.id} className="card-row" style={{ cursor: currentUser && currentUser.username !== 'admin' ? 'not-allowed' : 'default' }}>
                  <td className="td-main" data-label="User">
                    <div className="card-title-text">
                      <span className="card-title">{user.fullName}</span>
                      <span className="card-sub">@{user.username}</span>
                    </div>
                  </td>
                  <td data-label="Permissions">
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      {Object.entries(user.permissions).map(([key, value]) => 
                        value && (
                          <span
                            key={key}
                            style={{
                              padding: '0.25rem 0.5rem',
                              borderRadius: '12px',
                              fontSize: '0.75rem',
                              fontWeight: '500',
                              background: '#667eea20',
                              color: '#667eea'
                            }}
                          >
                            {permissionLabels[key]}
                          </span>
                        )
                      )}
                    </div>
                  </td>
                  <td data-label="Created">{new Date(user.createdAt).toLocaleDateString()}</td>
                  {currentUser && currentUser.username === 'admin' && (
                    <td className="td-actions" data-label="Actions">
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-icon-responsive"
                          onClick={() => handleEdit(user)}
                          title="Edit"
                          aria-label="Edit"
                        >
                          <span className="btn-icon" aria-hidden="true">✏️</span>
                          <span className="btn-label">Edit</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-icon-responsive"
                          onClick={() => handleDelete(user.id)}
                          title="Delete"
                          aria-label="Delete"
                        >
                          <span className="btn-icon" aria-hidden="true">🗑️</span>
                          <span className="btn-label">Delete</span>
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Users
