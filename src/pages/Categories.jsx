import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCategories, deleteCategory } from '../utils/storage'
import '../App.css'

function Categories() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)

  const loadCategories = async () => {
    const loaded = await getCategories()
    setCategories(loaded)
    setLoading(false)
  }

  useEffect(() => {
    loadCategories()
  }, [])

  const handleDelete = async (category) => {
    if (!window.confirm(`Delete category "${category.name}"?`)) return
    try {
      await deleteCategory(category.id)
      setCategories(prev => prev.filter(c => c.id !== category.id))
    } catch (error) {
      console.error(error)
      alert('Could not delete category. Make sure setup-categories.sql has been run.')
    }
  }

  const filtered = categories.filter(cat => {
    const q = searchTerm.toLowerCase()
    return (
      cat.name.toLowerCase().includes(q) ||
      (cat.description || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <div className="page-toolbar">
          <div className="search-field">
            <input
              type="text"
              className="form-input"
              placeholder="Search categories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearchTerm('')}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>
          <div className="page-header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-icon-responsive"
              onClick={() => navigate('/')}
              title="Back to Items"
              aria-label="Back to Items"
            >
              <span className="btn-icon" aria-hidden="true">←</span>
              <span className="btn-label">Items</span>
            </button>
            <button
              type="button"
              className="btn btn-primary btn-icon-responsive"
              onClick={() => navigate('/categories/new')}
              title="Add Category"
              aria-label="Add Category"
            >
              <span className="btn-icon" aria-hidden="true">➕</span>
              <span className="btn-label">Add</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="empty-state"><p>Loading categories...</p></div>
      ) : categories.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🏷️</div>
          <p>No categories yet. Add your first category.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <p>No categories match your search.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="table table-cards">
            <thead>
              <tr>
                <th>Category</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((category) => (
                <tr key={category.id} className="card-row">
                  <td className="td-main" data-label="Category">
                    <div className="card-title-text">
                      <span className="card-title">{category.name}</span>
                      <span className="card-sub">{category.description || 'No description'}</span>
                    </div>
                  </td>
                  <td className="td-actions" data-label="Actions">
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-icon-responsive"
                        onClick={() => navigate(`/categories/${category.id}/edit`)}
                        title="Edit"
                        aria-label="Edit"
                      >
                        <span className="btn-icon" aria-hidden="true">✏️</span>
                        <span className="btn-label">Edit</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-icon-responsive"
                        onClick={() => handleDelete(category)}
                        title="Delete"
                        aria-label="Delete"
                      >
                        <span className="btn-icon" aria-hidden="true">🗑️</span>
                        <span className="btn-label">Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Categories
