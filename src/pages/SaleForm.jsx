import React, { useState, useEffect, useRef, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getItems, getSales, saveSales, getCurrentStock, getCurrentStocksBatch, clearStockCache } from '../utils/storage'
import '../App.css'

const emptyFormData = () => ({
  customerName: 'Walk in Customer',
  invoiceNumber: '',
  date: new Date().toISOString().split('T')[0],
  narration: '',
})

function SaleForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)
  const searchRef = useRef(null)

  const [items, setItems] = useState([])
  const [stockMap, setStockMap] = useState({})
  const [sales, setSales] = useState([])
  const [editingSale, setEditingSale] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saleItems, setSaleItems] = useState([])
  const [formData, setFormData] = useState(emptyFormData())
  const [itemSearch, setItemSearch] = useState('')
  const [editingIndex, setEditingIndex] = useState(null)
  const [editValues, setEditValues] = useState({ quantity: '', price: '' })
  const [searchFocused, setSearchFocused] = useState(false)

  const applySaleToForm = (sale, catalogItems = []) => {
    setFormData({
      invoiceNumber: sale.invoiceNumber,
      customerName: sale.customerName,
      date: sale.date,
      narration: sale.narration || '',
    })
    setSaleItems(sale.items.map(item => {
      const catalog = catalogItems.find(c => c.id === item.itemId)
      return {
        ...item,
        originalPrice: item.originalPrice ?? catalog?.salePrice ?? item.price,
        total: item.quantity * item.price,
      }
    }))
  }

  useEffect(() => {
    let cancelled = false
    const loadData = async () => {
      const [loadedItems, loadedSales] = await Promise.all([getItems(), getSales()])
      if (cancelled) return
      setItems(loadedItems)
      setSales(loadedSales)

      const stocks = await getCurrentStocksBatch(loadedItems.map(i => i.id))
      if (!cancelled) setStockMap(stocks || {})

      if (id) {
        const sale = loadedSales.find(s => s.id === id)
        if (sale) {
          setEditingSale(sale)
          applySaleToForm(sale, loadedItems)
        } else {
          setNotFound(true)
        }
      }
      setLoading(false)
      setTimeout(() => searchRef.current?.focus(), 50)
    }
    loadData()
    return () => { cancelled = true }
  }, [id])

  const filteredItems = useMemo(() => {
    if (!itemSearch.trim()) return items
    const searchLower = itemSearch.toLowerCase()
    return items.filter(item =>
      item.code.toLowerCase().includes(searchLower) ||
      item.name.toLowerCase().includes(searchLower) ||
      (item.category && item.category.toLowerCase().includes(searchLower))
    )
  }, [items, itemSearch])

  const cartTotal = useMemo(
    () => saleItems.reduce((sum, item) => sum + item.total, 0),
    [saleItems]
  )

  const cartCount = useMemo(
    () => saleItems.reduce((sum, item) => sum + item.quantity, 0),
    [saleItems]
  )

  const generateUniqueInvoiceNumber = async () => {
    const currentSales = await getSales()
    const existingNumbers = new Set()
    currentSales.forEach(sale => {
      const match = sale.invoiceNumber.match(/^SV-(\d+)$/)
      if (match) existingNumbers.add(match[1])
    })

    let randomNumber
    let attempts = 0
    do {
      randomNumber = Math.floor(Math.random() * (99999 - 10001 + 1)) + 10001
      attempts++
      if (attempts > 1000) {
        randomNumber = parseInt(Date.now().toString().slice(-5))
        if (randomNumber < 10001) randomNumber += 10001
      }
    } while (existingNumbers.has(randomNumber.toString()))

    return `SV-${randomNumber.toString().padStart(5, '0')}`
  }

  const addItemToCart = async (item, qty = 1) => {
    const currentStock = stockMap[item.id] ?? await getCurrentStock(item.id)
    const existingIndex = saleItems.findIndex(s => s.itemId === item.id)
    const existingQty = existingIndex !== -1 ? saleItems[existingIndex].quantity : 0
    const totalQuantity = existingQty + qty

    if (currentStock <= 0) {
      alert('This item is out of stock!')
      return
    }
    if (totalQuantity > currentStock) {
      alert(`Insufficient stock! Available: ${currentStock}`)
      return
    }

    if (existingIndex !== -1) {
      const updated = [...saleItems]
      const line = updated[existingIndex]
      const newQty = line.quantity + qty
      updated[existingIndex] = {
        ...line,
        quantity: newQty,
        total: newQty * line.price,
      }
      setSaleItems(updated)
    } else {
      setSaleItems([
        ...saleItems,
        {
          itemId: item.id,
          itemName: item.name,
          itemCode: item.code,
          quantity: qty,
          originalPrice: item.salePrice,
          price: item.salePrice,
          total: qty * item.salePrice,
        },
      ])
    }

    setItemSearch('')
    searchRef.current?.focus()
  }

  const handleSearchKeyDown = async (e) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    if (filteredItems.length === 1) {
      await addItemToCart(filteredItems[0], 1)
    } else if (filteredItems.length > 1) {
      await addItemToCart(filteredItems[0], 1)
    }
  }

  const handleRemoveItem = (index) => {
    setSaleItems(saleItems.filter((_, i) => i !== index))
    if (editingIndex === index) {
      setEditingIndex(null)
      setEditValues({ quantity: '', price: '' })
    }
  }

  const bumpQty = async (index, delta) => {
    const line = saleItems[index]
    const newQty = line.quantity + delta
    if (newQty <= 0) {
      handleRemoveItem(index)
      return
    }
    const currentStock = stockMap[line.itemId] ?? await getCurrentStock(line.itemId)
    if (newQty > currentStock) {
      alert(`Insufficient stock! Available: ${currentStock}`)
      return
    }
    const updated = [...saleItems]
    updated[index] = {
      ...line,
      quantity: newQty,
      total: newQty * line.price,
    }
    setSaleItems(updated)
  }

  const handleEditItem = (index) => {
    const item = saleItems[index]
    setEditingIndex(index)
    setEditValues({ quantity: item.quantity.toString(), price: item.price.toString() })
  }

  const handleSaveEdit = async (index) => {
    const updatedItems = [...saleItems]
    const newQuantity = parseInt(editValues.quantity, 10)
    const newPrice = parseFloat(editValues.price)
    if (isNaN(newQuantity) || newQuantity <= 0) {
      alert('Please enter a valid quantity')
      return
    }
    if (isNaN(newPrice) || newPrice <= 0) {
      alert('Please enter a valid price')
      return
    }
    const currentStock = stockMap[updatedItems[index].itemId] ?? await getCurrentStock(updatedItems[index].itemId)
    if (newQuantity > currentStock) {
      alert(`Insufficient stock! Available: ${currentStock}`)
      return
    }
    updatedItems[index] = {
      ...updatedItems[index],
      quantity: newQuantity,
      price: newPrice,
      total: newQuantity * newPrice,
    }
    setSaleItems(updatedItems)
    setEditingIndex(null)
    setEditValues({ quantity: '', price: '' })
  }

  const handleCancelEdit = () => {
    setEditingIndex(null)
    setEditValues({ quantity: '', price: '' })
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    if (saleItems.length === 0) {
      alert('Please add at least one item')
      return
    }
    if (!formData.customerName.trim()) {
      alert('Please enter customer name')
      return
    }

    setSaving(true)
    try {
      const totalAmount = saleItems.reduce((sum, item) => sum + item.total, 0)

      if (editingSale) {
        const updatedSales = sales.map(s =>
          s.id === editingSale.id
            ? {
                ...s,
                customerName: formData.customerName,
                date: formData.date,
                narration: formData.narration,
                items: saleItems,
                totalAmount,
              }
            : s
        )
        await saveSales(updatedSales)
        clearStockCache()
      } else {
        const invoiceNumber = await generateUniqueInvoiceNumber()
        const newSale = {
          id: Date.now().toString(),
          customerName: formData.customerName,
          invoiceNumber,
          date: formData.date,
          narration: formData.narration,
          items: saleItems,
          totalAmount,
          createdAt: new Date().toISOString(),
        }
        await saveSales([newSale, ...sales])
        clearStockCache()
      }
      navigate('/sale')
    } catch (err) {
      console.error(err)
      alert('Failed to save sale. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const resetForm = () => {
    if (editingSale) {
      applySaleToForm(editingSale, items)
    } else {
      setFormData(emptyFormData())
      setSaleItems([])
    }
    setItemSearch('')
    setEditingIndex(null)
    setEditValues({ quantity: '', price: '' })
    searchRef.current?.focus()
  }

  if (loading) {
    return (
      <div className="page-container">
        <div className="empty-state"><p>Loading POS...</p></div>
      </div>
    )
  }

  if (isEdit && notFound) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Sale Not Found</h1>
        </div>
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <p>The sale you are trying to edit could not be found.</p>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/sale')}>
            Back to Sales
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="pos-screen">
      <div className="pos-topbar">
        <div className="pos-topbar-left">
          <button type="button" className="btn btn-secondary pos-back-btn" onClick={() => navigate('/sale')}>
            ← Back
          </button>
          <div>
            <h1 className="pos-title">
              {editingSale ? `Edit · ${editingSale.invoiceNumber}` : 'New Sale'}
            </h1>
            <p className="pos-subtitle">Tap a product to add · Enter to quick-add first result</p>
          </div>
        </div>
        <div className="pos-meta-fields">
          <div className="pos-meta-row">
            <div className="pos-field pos-field-date">
              <label>Date</label>
              <input
                type="date"
                className="form-input"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
            <div className="pos-field pos-field-grow">
              <label>Customer</label>
              <input
                type="text"
                className="form-input"
                value={formData.customerName}
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                placeholder="Walk in Customer"
              />
            </div>
          </div>
          <div className="pos-field pos-field-grow">
            <label>Note</label>
            <input
              type="text"
              className="form-input"
              value={formData.narration}
              onChange={(e) => setFormData({ ...formData, narration: e.target.value })}
              placeholder="Narration (optional)"
            />
          </div>
        </div>
      </div>

      <div className="pos-body">
        <section className="pos-catalog">
          <div className={`pos-search-wrap${searchFocused || itemSearch ? ' is-open' : ''}`}>
            <input
              ref={searchRef}
              type="text"
              className="form-input pos-search"
              placeholder="Search by code, name, or category..."
              value={itemSearch}
              onChange={(e) => setItemSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => {
                // allow dropdown click before close
                setTimeout(() => setSearchFocused(false), 150)
              }}
              autoComplete="off"
            />
            {itemSearch && (
              <button
                type="button"
                className="search-clear"
                onClick={() => {
                  setItemSearch('')
                  searchRef.current?.focus()
                }}
              >
                ✕
              </button>
            )}

            {/* Mobile: searchable dropdown list under search input */}
            {(searchFocused || itemSearch) && (
              <div className="pos-search-dropdown" role="listbox" aria-label="Products">
                {filteredItems.length === 0 ? (
                  <div className="pos-search-empty">
                    {items.length === 0 ? 'No items in catalog.' : 'No matching products.'}
                  </div>
                ) : (
                  filteredItems.map((item) => {
                    const stock = stockMap[item.id] ?? 0
                    const out = stock <= 0
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        className={`pos-search-option ${out ? 'out' : ''}`}
                        disabled={out}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={async () => {
                          await addItemToCart(item, 1)
                          setSearchFocused(false)
                        }}
                      >
                        <span className="pos-search-option-main">
                          <strong>{item.name}</strong>
                          <span>
                            {item.code}
                            {item.category ? ` · ${item.category}` : ''}
                          </span>
                        </span>
                        <span className="pos-search-option-meta">
                          <strong>PKR {Number(item.salePrice).toFixed(2)}</strong>
                          <span className={`pos-stock ${out ? 'bad' : stock < 10 ? 'low' : ''}`}>
                            {out ? 'Out' : `Stk ${stock}`}
                          </span>
                        </span>
                      </button>
                    )
                  })
                )}
              </div>
            )}
          </div>

          {/* Desktop / tablet: product cards */}
          {filteredItems.length === 0 ? (
            <div className="empty-state pos-empty pos-catalog-grid-only">
              <div className="empty-state-icon">📦</div>
              <p>{items.length === 0 ? 'No items in catalog. Add items first.' : 'No matching products.'}</p>
            </div>
          ) : (
            <div className="pos-product-grid pos-catalog-grid-only">
              {filteredItems.map((item) => {
                const stock = stockMap[item.id] ?? 0
                const out = stock <= 0
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`pos-product-card ${out ? 'out' : ''}`}
                    onClick={() => addItemToCart(item, 1)}
                    disabled={out}
                    title={out ? 'Out of stock' : `Add ${item.name}`}
                  >
                    <span className="pos-product-code">{item.code}</span>
                    <span className="pos-product-name">{item.name}</span>
                    {item.category ? <span className="pos-product-cat">{item.category}</span> : null}
                    <span className="pos-product-footer">
                      <strong>PKR {Number(item.salePrice).toFixed(2)}</strong>
                      <span className={`pos-stock ${out ? 'bad' : stock < 10 ? 'low' : ''}`}>
                        Stock {stock}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        <aside className="pos-cart">
          <div className="pos-cart-header">
            <h2>Cart</h2>
            <span className="pos-cart-count">{cartCount} items</span>
          </div>

          <div className="pos-cart-list">
            {saleItems.length === 0 ? (
              <div className="pos-cart-empty">
                <p>Cart is empty</p>
                <span>Select products from the left</span>
              </div>
            ) : (
              saleItems.map((item, index) => (
                <div key={`${item.itemId}-${index}`} className="pos-cart-line">
                  <div className="pos-cart-line-main">
                    <div className="pos-cart-line-title">
                      <div className="pos-cart-line-info">
                        <strong>{item.itemName}</strong>
                        <span className="pos-cart-line-code">{item.itemCode}</span>
                      </div>
                      {editingIndex !== index && (
                        <div className="pos-cart-line-icons">
                          <button
                            type="button"
                            className="pos-cart-icon-btn edit"
                            title="Edit"
                            aria-label="Edit"
                            onClick={() => handleEditItem(index)}
                          >
                            ✏️
                          </button>
                          <button
                            type="button"
                            className="pos-cart-icon-btn delete"
                            title="Remove"
                            aria-label="Remove"
                            onClick={() => handleRemoveItem(index)}
                          >
                            🗑️
                          </button>
                        </div>
                      )}
                    </div>
                    {editingIndex === index ? (
                      <div className="pos-cart-edit">
                        <input
                          type="number"
                          min="1"
                          className="form-input"
                          value={editValues.quantity}
                          onChange={(e) => setEditValues({ ...editValues, quantity: e.target.value })}
                          placeholder="Qty"
                        />
                        <input
                          type="number"
                          step="0.01"
                          className="form-input"
                          value={editValues.price}
                          onChange={(e) => setEditValues({ ...editValues, price: e.target.value })}
                          placeholder="Price"
                        />
                        <button type="button" className="btn btn-success" onClick={() => handleSaveEdit(index)}>✓</button>
                        <button type="button" className="btn btn-secondary" onClick={handleCancelEdit}>✕</button>
                      </div>
                    ) : (
                      <div className="pos-cart-controls">
                        <div className="pos-qty">
                          <button type="button" onClick={() => bumpQty(index, -1)} aria-label="Decrease">−</button>
                          <span>{item.quantity}</span>
                          <button type="button" onClick={() => bumpQty(index, 1)} aria-label="Increase">+</button>
                        </div>
                        <div className="pos-cart-price">
                          <span title="Original sale price">
                            @ {(item.originalPrice ?? item.price).toFixed(2)}
                          </span>
                          <strong title="Current sale price">
                            PKR {item.price.toFixed(2)}
                          </strong>
                          {item.quantity > 1 && (
                            <em className="pos-cart-line-total">
                              Total {item.total.toFixed(2)}
                            </em>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pos-checkout">
            <div className="pos-total">
              <span>Total</span>
              <strong>PKR {cartTotal.toFixed(2)}</strong>
            </div>
            <div className="pos-checkout-actions">
              <button type="button" className="btn btn-secondary" onClick={resetForm} disabled={saving}>
                Clear
              </button>
              <button
                type="button"
                className="btn btn-primary pos-pay-btn"
                onClick={handleSubmit}
                disabled={saving || saleItems.length === 0}
              >
                {saving ? 'Saving...' : editingSale ? 'Update Sale' : 'Complete Sale'}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default SaleForm
