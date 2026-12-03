import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getItems, getPurchases, savePurchases } from '../utils/storage'
import '../App.css'

function StockPurchaseForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEditing = Boolean(id)
  const [items, setItems] = useState([])
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [purchaseItems, setPurchaseItems] = useState([])
  const [formData, setFormData] = useState({
    invoiceNumber: '',
    supplierName: 'Random',
    date: new Date().toISOString().split('T')[0],
    narration: '',
  })
  const [selectedItem, setSelectedItem] = useState({
    itemId: '',
    quantity: '',
    price: '',
  })
  const [itemSearch, setItemSearch] = useState('')
  const [showItemDropdown, setShowItemDropdown] = useState(false)
  const [editingIndex, setEditingIndex] = useState(null)
  const [editValues, setEditValues] = useState({ quantity: '', price: '' })

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const [loadedItems, loadedList] = await Promise.all([
        getItems(),
        getPurchases()
      ])
      if (cancelled) return
      setItems(loadedItems)
      setPurchases(loadedList)

      if (id) {
        const purchase = loadedList.find(r => r.id === id)
        if (!purchase) {
          alert('Purchase not found.')
          navigate('/stock-purchase', { replace: true })
          return
        }
        setFormData({
          invoiceNumber: purchase.invoiceNumber,
          supplierName: purchase.supplierName,
          date: purchase.date,
          narration: purchase.narration || '',
        })
        setPurchaseItems(purchase.items.map(item => ({
          ...item,
          total: item.quantity * item.price
        })))
      }
      setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [id])

  const handleCancel = () => {
    navigate('/stock-purchase')
  }

  const generateUniqueInvoiceNumber = async () => {
    // Always get fresh data from storage
    const currentPurchases = await getPurchases()
    const existingNumbers = new Set()
    
    // Collect all existing invoice numbers
    currentPurchases.forEach(purchase => {
      const match = purchase.invoiceNumber.match(/^PRC-(\d+)$/)
      if (match) {
        existingNumbers.add(match[1])
      }
    })
    
    // Generate random 5-digit number (10001 to 99999)
    let randomNumber
    let attempts = 0
    do {
      randomNumber = Math.floor(Math.random() * (99999 - 10001 + 1)) + 10001
      attempts++
      if (attempts > 1000) {
        // Fallback to timestamp-based if too many attempts
        randomNumber = parseInt(Date.now().toString().slice(-5))
        if (randomNumber < 10001) randomNumber += 10001
      }
    } while (existingNumbers.has(randomNumber.toString()))
    
    return `PRC-${randomNumber.toString().padStart(5, '0')}`
  }

  const handleAddItem = () => {
    if (!selectedItem.itemId || !selectedItem.quantity || !selectedItem.price) {
      alert('Please fill all fields')
      return
    }

    const item = items.find(i => i.id === selectedItem.itemId)
    const existingItemIndex = purchaseItems.findIndex(p => p.itemId === selectedItem.itemId)
    
    if (existingItemIndex !== -1) {
      // Item already exists, update quantity
      const updatedItems = [...purchaseItems]
      const existingItem = updatedItems[existingItemIndex]
      const newQuantity = existingItem.quantity + parseInt(selectedItem.quantity)
      updatedItems[existingItemIndex] = {
        ...existingItem,
        quantity: newQuantity,
        total: newQuantity * existingItem.price,
      }
      setPurchaseItems(updatedItems)
    } else {
      // New item, add it
      const newPurchaseItem = {
        itemId: selectedItem.itemId,
        itemName: item.name,
        itemCode: item.code,
        quantity: parseInt(selectedItem.quantity),
        price: parseFloat(selectedItem.price),
        total: parseFloat(selectedItem.quantity) * parseFloat(selectedItem.price),
      }
      setPurchaseItems([...purchaseItems, newPurchaseItem])
    }
    
    setSelectedItem({ itemId: '', quantity: '', price: '' })
    setItemSearch('')
  }

  const handleRemoveItem = (index) => {
    setPurchaseItems(purchaseItems.filter((_, i) => i !== index))
  }

  const handleEditItem = (index) => {
    const item = purchaseItems[index]
    setEditingIndex(index)
    setEditValues({ quantity: item.quantity.toString(), price: item.price.toString() })
  }

  const handleSaveEdit = (index) => {
    const updatedItems = [...purchaseItems]
    const newQuantity = parseInt(editValues.quantity)
    const newPrice = parseFloat(editValues.price)
    updatedItems[index] = {
      ...updatedItems[index],
      quantity: newQuantity,
      price: newPrice,
      total: newQuantity * newPrice,
    }
    setPurchaseItems(updatedItems)
    setEditingIndex(null)
    setEditValues({ quantity: '', price: '' })
  }

  const handleCancelEdit = () => {
    setEditingIndex(null)
    setEditValues({ quantity: '', price: '' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (purchaseItems.length === 0) {
      alert('Please add at least one item')
      return
    }

    const totalAmount = purchaseItems.reduce((sum, item) => sum + item.total, 0)
    
    if (isEditing) {
      // Update existing purchase
      const updatedPurchases = purchases.map(p => 
        p.id === id 
          ? {
              ...p,
              supplierName: formData.supplierName,
              date: formData.date,
              narration: formData.narration,
              items: purchaseItems,
              totalAmount: totalAmount,
            }
          : p
      )
      await savePurchases(updatedPurchases)
    } else {
      // Generate unique invoice number on save for new purchase
      const invoiceNumber = await generateUniqueInvoiceNumber()
      const newPurchase = {
        id: Date.now().toString(),
        invoiceNumber: invoiceNumber,
        supplierName: formData.supplierName,
        date: formData.date,
        narration: formData.narration,
        items: purchaseItems,
        totalAmount: totalAmount,
        createdAt: new Date().toISOString(),
      }
      const updatedPurchases = [newPurchase, ...purchases]
      await savePurchases(updatedPurchases)
    }
    
    navigate('/stock-purchase')
  }

  const resetForm = () => {
    setFormData({
      invoiceNumber: '', // Will be generated on save
      supplierName: 'Random',
      date: new Date().toISOString().split('T')[0],
      narration: '',
    })
    setPurchaseItems([])
    setSelectedItem({ itemId: '', quantity: '', price: '' })
    setItemSearch('')
    setShowItemDropdown(false)
    setEditingIndex(null)
    setEditValues({ quantity: '', price: '' })
  }

  const getItemPrice = (itemId) => {
    const item = items.find(i => i.id === itemId)
    return item ? item.purchasePrice : 0
  }

  const handleItemSelect = (itemId) => {
    const item = items.find(i => i.id === itemId)
    setSelectedItem({
      ...selectedItem,
      itemId: itemId,
      quantity: itemId ? 1 : '',
      price: getItemPrice(itemId).toString(),
    })
    setItemSearch(item ? item.name : '')
    setShowItemDropdown(false)
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && selectedItem.itemId && selectedItem.quantity && selectedItem.price) {
      e.preventDefault()
      handleAddItem()
    }
  }

  const filteredItems = items.filter(item => {
    if (!itemSearch.trim()) {
      return true // Show all items when search is empty
    }
    const searchLower = itemSearch.toLowerCase()
    return item.code.toLowerCase().includes(searchLower) || 
           item.name.toLowerCase().includes(searchLower)
  })

  if (loading) {
    return (
      <div className="page-container">
        <div className="empty-state"><p>Loading...</p></div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">{isEditing ? 'Edit Stock Purchase' : 'New Stock Purchase'}</h1>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Date *</label>
            <input
              type="date"
              className="form-input"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Supplier Name *</label>
            <input
              type="text"
              className="form-input"
              value={formData.supplierName}
              onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
              required
            />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Narration / Note</label>
          <textarea
            className="form-input"
            rows="3"
            value={formData.narration}
            onChange={(e) => setFormData({ ...formData, narration: e.target.value })}
            placeholder="Add any notes or narration here..."
          />
        </div>

        <div style={{ marginTop: '2rem', marginBottom: '1rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Add Items</h3>
          <div className="add-item-row">
            <div className="add-item-search">
              <input
                type="text"
                className="form-input"
                placeholder="Search and select item..."
                value={itemSearch}
                onChange={(e) => {
                  setItemSearch(e.target.value)
                  setShowItemDropdown(true)
                  if (!e.target.value) {
                    setSelectedItem({ ...selectedItem, itemId: '', quantity: '', price: '' })
                  }
                }}
                onFocus={() => {
                  setShowItemDropdown(true)
                  if (!itemSearch) {
                    // Show all items when focused and search is empty
                  }
                }}
                onBlur={() => setTimeout(() => setShowItemDropdown(false), 200)}
                onKeyPress={handleKeyPress}
              />
              {showItemDropdown && filteredItems.length > 0 && (
                <div className="item-dropdown">
                  {filteredItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleItemSelect(item.id)}
                      className="item-dropdown-option"
                      onMouseEnter={(e) => e.target.style.backgroundColor = '#f0f0f0'}
                      onMouseLeave={(e) => e.target.style.backgroundColor = 'white'}
                    >
                      <strong>{item.code}</strong> - {item.name}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <input
              type="number"
              step="1"
              min="1"
              className="form-input"
              placeholder="Quantity"
              value={selectedItem.quantity}
              onChange={(e) => {
                const val = e.target.value
                if (val === '' || (!isNaN(val) && parseInt(val) >= 0)) {
                  setSelectedItem({ ...selectedItem, quantity: val === '' ? '' : parseInt(val) || '' })
                }
              }}
            />
            <input
              type="number"
              step="0.01"
              className="form-input"
              placeholder="Price"
              value={selectedItem.price}
              onChange={(e) => setSelectedItem({ ...selectedItem, price: e.target.value })}
            />
            <button
              type="button"
              className="btn btn-success"
              onClick={handleAddItem}
            >
              Add
            </button>
          </div>

          {purchaseItems.length > 0 && (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Quantity</th>
                    <th>Price</th>
                    <th>Total</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseItems.map((item, index) => (
                    <tr key={index}>
                      <td>{item.itemName}</td>
                      <td>
                        {editingIndex === index ? (
                          <input
                            type="number"
                            step="1"
                            min="1"
                            className="form-input"
                            style={{ width: '80px', padding: '0.25rem' }}
                            value={editValues.quantity}
                            onChange={(e) => {
                              const val = e.target.value
                              if (val === '' || (!isNaN(val) && parseInt(val) >= 0)) {
                                setEditValues({ ...editValues, quantity: val === '' ? '' : parseInt(val) || '' })
                              }
                            }}
                          />
                        ) : (
                          item.quantity
                        )}
                      </td>
                      <td>
                        {editingIndex === index ? (
                          <input
                            type="number"
                            step="0.01"
                            className="form-input"
                            style={{ width: '100px', padding: '0.25rem' }}
                            value={editValues.price}
                            onChange={(e) => setEditValues({ ...editValues, price: e.target.value })}
                          />
                        ) : (
                          `PKR ${item.price.toFixed(2)}`
                        )}
                      </td>
                      <td>PKR {editingIndex === index ? (parseFloat(editValues.quantity || 0) * parseFloat(editValues.price || 0)).toFixed(2) : item.total.toFixed(2)}</td>
                      <td>
                        {editingIndex === index ? (
                          <div style={{ display: 'flex', gap: '0.25rem' }}>
                            <button
                              type="button"
                              className="btn btn-success"
                              onClick={() => handleSaveEdit(index)}
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                            >
                              ✓
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={handleCancelEdit}
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', gap: '0.25rem' }}>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => handleEditItem(index)}
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                            >
                              ✏️
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger"
                              onClick={() => handleRemoveItem(index)}
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                            >
                              🗑️
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="table-total">
                Total: PKR {purchaseItems.reduce((sum, item) => sum + item.total, 0).toFixed(2)}
              </div>
            </div>
          )}
        </div>

        <div className="form-actions">
          {!isEditing && (
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              Clear
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={handleCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {isEditing ? 'Update Purchase' : 'Save Purchase'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default StockPurchaseForm
