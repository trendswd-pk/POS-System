import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getPurchases } from '../utils/storage'
import { printStockPurchase } from '../utils/printStockPurchase'
import '../App.css'

function StockPurchaseView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [purchase, setPurchase] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const list = await getPurchases()
      if (cancelled) return
      setPurchase(list.find(r => r.id === id) || null)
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

  if (!purchase) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Purchase Invoice</h1>
          <div className="page-toolbar">
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/stock-purchase')}>
              ← Back
            </button>
          </div>
        </div>
        <div className="empty-state"><p>Purchase not found.</p></div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Purchase Invoice - {purchase.invoiceNumber}</h1>
        <div className="page-toolbar">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/stock-purchase')}>
            ← Back
          </button>
          <button type="button" className="btn btn-primary" onClick={() => printStockPurchase(purchase)}>
            🖨️ Print
          </button>
        </div>
      </div>
      <div style={{ padding: '1rem 0' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <div className="detail-grid">
            <div>
              <strong>Date:</strong> {new Date(purchase.date).toLocaleDateString()}
            </div>
            <div>
              <strong>Supplier:</strong> {purchase.supplierName}
            </div>
          </div>
          {purchase.narration && (
            <div style={{ marginTop: '1rem' }}>
              <strong>Narration:</strong> {purchase.narration}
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
              {purchase.items.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.itemName}</td>
                  <td>{item.quantity}</td>
                  <td>PKR {item.price.toFixed(2)}</td>
                  <td>PKR {(item.quantity * item.price).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 'bold', borderTop: '2px solid #e5e7eb' }}>
                <td colSpan="3" style={{ textAlign: 'right' }}>Total Amount:</td>
                <td>PKR {purchase.totalAmount.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}

export default StockPurchaseView
