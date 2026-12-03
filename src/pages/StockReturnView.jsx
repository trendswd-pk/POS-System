import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getStockReturns } from '../utils/storage'
import { printStockReturn } from '../utils/printStockReturn'
import '../App.css'

function StockReturnView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [return_, setReturn_] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const list = await getStockReturns()
      if (cancelled) return
      setReturn_(list.find(r => r.id === id) || null)
      setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [id])

  if (loading) {
    return (
      <div className="page-container">
        <div className="empty-state"><p>Loading...</p></div>
      </div>
    )
  }

  if (!return_) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Stock Return</h1>
          <div className="page-toolbar">
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/stock-return')}>
              ← Back
            </button>
          </div>
        </div>
        <div className="empty-state"><p>Stock return not found.</p></div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Stock Return - {return_.returnNumber}</h1>
        <div className="page-toolbar">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/stock-return')}>
            ← Back
          </button>
          <button type="button" className="btn btn-primary" onClick={() => printStockReturn(return_)}>
            🖨️ Print
          </button>
        </div>
      </div>
      <div style={{ padding: '1rem 0' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <div className="detail-grid">
            <div>
              <strong>Date:</strong> {new Date(return_.date).toLocaleDateString()}
            </div>
            <div>
              <strong>Supplier:</strong> {return_.supplierName}
            </div>
          </div>
          {return_.narration && (
            <div style={{ marginTop: '1rem' }}>
              <strong>Narration:</strong> {return_.narration}
            </div>
          )}
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Quantity</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {return_.items.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.itemName}</td>
                  <td>{item.quantity}</td>
                  <td>PKR {item.price?.toFixed(2) || '0.00'}</td>
                  <td>PKR {((item.quantity || 0) * (item.price || 0)).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 'bold', borderTop: '2px solid #e5e7eb' }}>
                <td colSpan="3" style={{ textAlign: 'right' }}>Total Amount:</td>
                <td>PKR {return_.totalAmount?.toFixed(2) || '0.00'}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}

export default StockReturnView
