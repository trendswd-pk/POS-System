import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getItems, getPurchases, getStockReturns, getSales, getSaleReturns } from '../utils/storage'
import '../App.css'

function ItemMovement() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [selectedItem, setSelectedItem] = useState(null)
  const [movementHistory, setMovementHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateFromFilter, setDateFromFilter] = useState('')
  const [dateToFilter, setDateToFilter] = useState('')

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const items = await getItems()
      if (cancelled) return
      const found = items.find(item => item.id === id)
      if (!found) {
        navigate('/', { replace: true })
        return
      }
      setSelectedItem(found)
      const history = await getMovementHistory(found.id)
      if (cancelled) return
      setMovementHistory(history)
      setLoading(false)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [id])

  const getMovementHistory = async (itemId) => {
    const purchases = await getPurchases()
    const stockReturns = await getStockReturns()
    const sales = await getSales()
    const saleReturns = await getSaleReturns()

    const movements = []

    // Get purchases
    purchases.forEach(purchase => {
      purchase.items.forEach(item => {
        if (item.itemId === itemId) {
          const price = parseFloat(item.price) || 0
          const quantity = parseFloat(item.quantity) || 0
          movements.push({
            date: purchase.date,
            invoiceNumber: purchase.invoiceNumber,
            quantity: quantity,
            status: 'Purchase',
            statusIcon: '🛒',
            totalPrice: quantity * price,
            type: 'purchase'
          })
        }
      })
    })

    // Get stock returns
    stockReturns.forEach(return_ => {
      return_.items.forEach(item => {
        if (item.itemId === itemId) {
          const price = parseFloat(item.price) || 0
          const quantity = parseFloat(item.quantity) || 0
          movements.push({
            date: return_.date,
            invoiceNumber: return_.returnNumber,
            quantity: -quantity, // Negative for return
            status: 'Purchase Return',
            statusIcon: '↩️',
            totalPrice: quantity * price,
            type: 'stockReturn'
          })
        }
      })
    })

    // Get sales
    sales.forEach(sale => {
      sale.items.forEach(item => {
        if (item.itemId === itemId) {
          const price = parseFloat(item.price) || 0
          const quantity = parseFloat(item.quantity) || 0
          movements.push({
            date: sale.date,
            invoiceNumber: sale.invoiceNumber,
            quantity: -quantity, // Negative for sale
            status: 'Sale',
            statusIcon: '💰',
            totalPrice: quantity * price,
            type: 'sale'
          })
        }
      })
    })

    // Get sale returns
    saleReturns.forEach(return_ => {
      return_.items.forEach(item => {
        if (item.itemId === itemId) {
          const price = parseFloat(item.price) || 0
          const quantity = parseFloat(item.quantity) || 0
          movements.push({
            date: return_.date,
            invoiceNumber: return_.returnNumber,
            quantity: quantity,
            status: 'Sale Return',
            statusIcon: '🔄',
            totalPrice: quantity * price,
            type: 'saleReturn'
          })
        }
      })
    })

    // Sort by date (oldest first, then newest)
    movements.sort((a, b) => {
      const dateA = new Date(a.date)
      const dateB = new Date(b.date)
      return dateA - dateB
    })

    return movements
  }

  const getFilteredMovements = () => {
    return movementHistory.filter(movement => {
      // Status filter
      const matchesStatus = statusFilter === 'all' || movement.type === statusFilter

      // Date range filter
      if (dateFromFilter || dateToFilter) {
        const movementDate = new Date(movement.date)
        movementDate.setHours(0, 0, 0, 0) // Reset time to start of day

        if (dateFromFilter) {
          const fromDate = new Date(dateFromFilter)
          fromDate.setHours(0, 0, 0, 0)
          if (movementDate < fromDate) return false
        }

        if (dateToFilter) {
          const toDate = new Date(dateToFilter)
          toDate.setHours(23, 59, 59, 999) // Set to end of day
          if (movementDate > toDate) return false
        }
      }

      return matchesStatus
    })
  }

  const filteredMovements = getFilteredMovements()

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">
          {selectedItem
            ? `Movement History - ${selectedItem.name} (${selectedItem.code})`
            : 'Movement History'}
        </h1>
        <div className="page-toolbar">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
            ← Back
          </button>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <p>Loading...</p>
        </div>
      ) : (
        <>
          <div style={{ padding: '1rem 0', borderBottom: '1px solid #e5e7eb', marginBottom: '1rem' }}>
            <div className="filter-grid">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.875rem', marginBottom: '0.5rem' }}>Status Filter</label>
                <select
                  className="form-input"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{ padding: '0.5rem' }}
                >
                  <option value="all">All Status</option>
                  <option value="purchase">Purchase</option>
                  <option value="stockReturn">Purchase Return</option>
                  <option value="sale">Sale</option>
                  <option value="saleReturn">Sale Return</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.875rem', marginBottom: '0.5rem' }}>From Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={dateFromFilter}
                  onChange={(e) => setDateFromFilter(e.target.value)}
                  style={{ padding: '0.5rem' }}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.875rem', marginBottom: '0.5rem' }}>To Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={dateToFilter}
                  onChange={(e) => setDateToFilter(e.target.value)}
                  style={{ padding: '0.5rem' }}
                />
              </div>
            </div>
          </div>

          {movementHistory.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem' }}>
              <div className="empty-state-icon">📊</div>
              <p>No movement history found for this item.</p>
            </div>
          ) : filteredMovements.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem' }}>
              <div className="empty-state-icon">🔍</div>
              <p>No movements found matching the selected filters.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Invoice Number</th>
                    <th>Quantity</th>
                    <th>Status</th>
                    <th>Total Price</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMovements.map((movement, index) => (
                    <tr key={index}>
                      <td>{new Date(movement.date).toLocaleDateString()}</td>
                      <td>{movement.invoiceNumber}</td>
                      <td style={{
                        fontWeight: 'bold',
                        color: movement.quantity > 0 ? '#10b981' : '#ef4444'
                      }}>
                        {movement.quantity > 0 ? '+' : ''}{movement.quantity}
                      </td>
                      <td>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '12px',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          background: movement.type === 'purchase' ? '#10b98120' :
                                     movement.type === 'stockReturn' ? '#f59e0b20' :
                                     movement.type === 'sale' ? '#667eea20' : '#764ba220',
                          color: movement.type === 'purchase' ? '#10b981' :
                                 movement.type === 'stockReturn' ? '#f59e0b' :
                                 movement.type === 'sale' ? '#667eea' : '#764ba2'
                        }}>
                          <span>{movement.statusIcon}</span>
                          <span>{movement.status}</span>
                        </span>
                      </td>
                      <td>PKR {movement.totalPrice.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="form-actions" style={{ marginTop: '1rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
              Back
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default ItemMovement
