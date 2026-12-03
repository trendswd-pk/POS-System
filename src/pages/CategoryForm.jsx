import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getCategories, saveCategory } from '../utils/storage'
import '../App.css'

function CategoryForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEditing = Boolean(id)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  })

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!isEditing) {
        setLoading(false)
        return
      }
      const categories = await getCategories()
      if (cancelled) return
      const found = categories.find(c => c.id === id)
      if (!found) {
        navigate('/categories', { replace: true })
        return
      }
      setFormData({
        name: found.name,
        description: found.description || '',
      })
      setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [id, isEditing, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      alert('Category name is required')
      return
    }

    setSaving(true)
    try {
      await saveCategory({
        id: isEditing ? id : undefined,
        name: formData.name,
        description: formData.description,
      })
      navigate('/categories')
    } catch (error) {
      console.error(error)
      const msg = error?.message?.includes('duplicate') || error?.code === '23505'
        ? 'A category with this name already exists.'
        : 'Could not save category. Make sure setup-categories.sql has been run.'
      alert(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">{isEditing ? 'Edit Category' : 'Add Category'}</h1>
      </div>

      {loading ? (
        <div className="empty-state"><p>Loading...</p></div>
      ) : (
        <form className="settings-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Category Name *</label>
            <input
              type="text"
              className="form-input"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Shuttle, Racket, Grip"
              required
              maxLength={80}
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-input"
              rows="3"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Optional notes"
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/categories')} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Update Category' : 'Add Category'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default CategoryForm
