import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getItems, upsertItem, getCategories } from '../utils/storage'
import '../App.css'

function ItemForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEditing = Boolean(id)

  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [editingItem, setEditingItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    category: '',
    purchasePrice: '',
    salePrice: '',
  })

  const getNextItemCode = (list) => {
    if (list.length === 0) {
      return '10001'
    }
    const codes = list
      .map(item => {
        const codeNum = parseInt(item.code)
        return isNaN(codeNum) ? 0 : codeNum
      })
      .filter(code => code >= 10001)

    if (codes.length === 0) {
      return '10001'
    }

    return (Math.max(...codes) + 1).toString()
  }

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const [loadedItems, loadedCategories] = await Promise.all([
        getItems(),
        getCategories(),
      ])
      if (cancelled) return
      setItems(loadedItems)
      setCategories(loadedCategories)

      if (isEditing) {
        const found = loadedItems.find(item => item.id === id)
        if (!found) {
          navigate('/', { replace: true })
          return
        }
        setEditingItem(found)
        setFormData({
          name: found.name,
          code: found.code,
          category: found.category || '',
          purchasePrice: found.purchasePrice.toString(),
          salePrice: found.salePrice.toString(),
        })
      } else {
        setFormData({
          name: '',
          code: getNextItemCode(loadedItems),
          category: '',
          purchasePrice: '',
          salePrice: '',
        })
      }
      setLoading(false)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [id])

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Duplicate code check (exclude current item while editing)
    const codeTaken = items.some(
      (item) =>
        item.code === formData.code &&
        (!editingItem || item.id !== editingItem.id)
    )
    if (codeTaken) {
      alert('Item code already exists. Please use a unique code.')
      return
    }

    const payload = {
      id: editingItem ? editingItem.id : undefined,
      name: formData.name.trim(),
      code: formData.code.trim(),
      category: formData.category,
      purchasePrice: parseFloat(formData.purchasePrice),
      salePrice: parseFloat(formData.salePrice),
    }

    try {
      // Upsert keeps the same UUID so sales/purchases/stock stay linked
      await upsertItem(payload)
      navigate('/')
    } catch (error) {
      console.error('Error saving item:', error)
      alert('Error saving item. Please check console for details.')
    }
  }

  const handleCancel = () => {
    navigate('/')
  }

  const categoryOptions = [...categories]
  if (
    formData.category &&
    !categories.some(c => c.name.toLowerCase() === formData.category.toLowerCase())
  ) {
    categoryOptions.push({ id: 'legacy', name: formData.category })
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">{isEditing ? 'Edit Item' : 'Add New Item'}</h1>
      </div>

      {loading ? (
        <div className="empty-state">
          <p>Loading...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Item Code *</label>
            <input
              type="text"
              className="form-input"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Item Name *</label>
            <input
              type="text"
              className="form-input"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-input"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            >
              <option value="">Select category</option>
              {categoryOptions.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
            <p className="form-hint">
              Categories manage karne ke liye{' '}
              <button type="button" className="link-btn" onClick={() => navigate('/categories')}>
                Categories list
              </button>{' '}
              kholo.
            </p>
          </div>
          <div className="form-group">
            <label className="form-label">Purchase Price *</label>
            <input
              type="number"
              step="0.01"
              className="form-input"
              value={formData.purchasePrice}
              onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Sale Price *</label>
            <input
              type="number"
              step="0.01"
              className="form-input"
              value={formData.salePrice}
              onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
              required
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={handleCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {isEditing ? 'Update' : 'Add'} Item
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default ItemForm
