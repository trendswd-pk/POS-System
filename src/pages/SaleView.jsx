import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getSales } from '../utils/storage'
import { printSaleInvoice } from '../utils/printSaleInvoice'
import '../App.css'

function SaleView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [sale, setSale] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const sales = await getSales()
      if (cancelled) return
      setSale(sales.find(s => s.id === id) || null)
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

  if (!sale) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Sale Not Found</h1>
        </div>
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <p>The requested sale could not be found.</p>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/sale')}>
            ← Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Sale Invoice - {sale.invoiceNumber}</h1>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div>
            <strong>Date:</strong> {new Date(sale.date).toLocaleDateString()}
          </div>
          <div>
            <strong>Customer:</strong> {sale.customerName}
          </div>
        </div>
        {sale.narration && (
          <div style={{ marginTop: '1rem' }}>
            <strong>Narration:</strong> {sale.narration}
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
            {sale.items.map((item, idx) => (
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
              <td>PKR {sale.totalAmount.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="form-actions" style={{ marginTop: '1rem', justifyContent: 'flex-end', gap: '0.5rem' }}>
        <button type="button" className="btn btn-primary" onClick={() => printSaleInvoice(sale)}>
          🖨️ Print
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => navigate('/sale')}>
          ← Back
        </button>
      </div>
    </div>
  )
}

export default SaleView
