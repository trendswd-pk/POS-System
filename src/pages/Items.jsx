import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getItems, deleteItem } from '../utils/storage'
import RowActionMenu from '../components/RowActionMenu'
import '../App.css'

function Items() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [openMenuId, setOpenMenuId] = useState(null)
  const [expandedId, setExpandedId] = useState(null)

  const toggleCard = (id) => {
    setExpandedId((current) => (current === id ? null : id))
    setOpenMenuId(null)
  }

  useEffect(() => {
    loadItems()
  }, [])

  const loadItems = async () => {
    const loadedItems = await getItems()
    setItems(loadedItems)
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      try {
        await deleteItem(id)
        setItems(items.filter(item => item.id !== id))
      } catch (error) {
        console.error('Error deleting item:', error)
        alert('Error deleting item. Please try again.')
      }
    }
  }

  const filteredItems = items.filter(item => {
    const searchLower = searchTerm.toLowerCase()
    return (
      item.code.toLowerCase().includes(searchLower) ||
      item.name.toLowerCase().includes(searchLower) ||
      item.category.toLowerCase().includes(searchLower)
    )
  })

  const handleMenuAction = (action, item) => {
    setOpenMenuId(null)
    if (action === 'movement') {
      navigate(`/items/${item.id}/movement`)
    } else if (action === 'edit') {
      navigate(`/items/${item.id}/edit`)
    } else if (action === 'delete') {
      handleDelete(item.id)
    }
  }

  const getMenuItems = (item) => [
    { key: 'movement', icon: '📊', label: 'Movement', onClick: () => handleMenuAction('movement', item) },
    { key: 'edit', icon: '✏️', label: 'Edit', onClick: () => handleMenuAction('edit', item) },
    { key: 'delete', icon: '🗑️', label: 'Delete', danger: true, onClick: () => handleMenuAction('delete', item) },
  ]

  const renderMenu = (item) => (
    <RowActionMenu
      open={openMenuId === item.id}
      onToggle={() => setOpenMenuId(openMenuId === item.id ? null : item.id)}
      onClose={() => setOpenMenuId(null)}
      items={getMenuItems(item)}
    />
  )

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title"><span className="title-full">Items Management</span><span className="title-short">Items</span></h1>
        <div className="page-toolbar">
          <div className="search-field">
            <input
              type="text"
              className="form-input"
              placeholder="Search items..."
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
          <div className="page-header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-icon-responsive"
              onClick={() => navigate('/categories')}
              title="Categories"
              aria-label="Categories"
            >
              <span className="btn-icon" aria-hidden="true">🏷️</span>
              <span className="btn-label">Categories</span>
            </button>
            <button
              type="button"
              className="btn btn-primary btn-icon-responsive"
              onClick={() => navigate('/items/new')}
              title="Add Item"
              aria-label="Add Item"
            >
              <span className="btn-icon" aria-hidden="true">➕</span>
              <span className="btn-label">Add</span>
            </button>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📦</div>
          <p>No items found. Add your first item to get started.</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <p>No items found matching your search.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="table table-cards accordion-cards items-cards">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Category</th>
                <th>Purchase Price</th>
                <th>Sale Price</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const isExpanded = expandedId === item.id
                return (
                  <tr
                    key={item.id}
                    className={`card-row${isExpanded ? ' is-expanded' : ''}`}
                    onClick={() => toggleCard(item.id)}
                  >
                    <td className="td-main" data-label="Item">
                      <div className="card-title-text">
                        <span className="card-title">
                          {item.name}
                          <span className={`card-expand-chevron${isExpanded ? ' open' : ''}`} aria-hidden="true">▾</span>
                        </span>
                        <span className="card-sub">{item.code}{item.category ? ` · ${item.category}` : ''}</span>
                      </div>
                    </td>
                    <td className="td-detail" data-label="Purchase">PKR {item.purchasePrice.toFixed(2)}</td>
                    <td className="td-detail" data-label="Sale">PKR {item.salePrice.toFixed(2)}</td>
                    <td
                      className="td-actions"
                      data-label="Actions"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {renderMenu(item)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Items
