import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPurchases } from '../utils/storage'
import { printStockPurchase } from '../utils/printStockPurchase'
import RowActionMenu from '../components/RowActionMenu'
import '../App.css'

function StockPurchase() {
  const navigate = useNavigate()
  const [purchases, setPurchases] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [openMenuId, setOpenMenuId] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const loadedList = await getPurchases()
    setPurchases(loadedList)
  }

  const filteredPurchases = purchases.filter(purchase => {
    const searchLower = searchTerm.toLowerCase()
    return (
      purchase.invoiceNumber.toLowerCase().includes(searchLower) ||
      purchase.supplierName.toLowerCase().includes(searchLower) ||
      purchase.date.toLowerCase().includes(searchLower) ||
      purchase.items.some(item =>
        item.itemName.toLowerCase().includes(searchLower) ||
        item.itemCode.toLowerCase().includes(searchLower)
      )
    )
  })

  const renderMenu = (purchase) => (
    <RowActionMenu
      open={openMenuId === purchase.id}
      onToggle={() => setOpenMenuId(openMenuId === purchase.id ? null : purchase.id)}
      onClose={() => setOpenMenuId(null)}
      items={[
        { key: 'view', icon: '👁️', label: 'View', onClick: () => { setOpenMenuId(null); navigate(`/stock-purchase/${purchase.id}`) } },
        { key: 'edit', icon: '✏️', label: 'Edit', onClick: () => { setOpenMenuId(null); navigate(`/stock-purchase/${purchase.id}/edit`) } },
        { key: 'print', icon: '🖨️', label: 'Print', onClick: () => { setOpenMenuId(null); printStockPurchase(purchase) } },
      ]}
    />
  )

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Stock Purchase</h1>
        <div className="page-toolbar">
          <div className="search-field">
            <input
              type="text"
              className="form-input"
              placeholder="Search by invoice, supplier, date, or items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="search-clear" title="Clear search">✕</button>
            )}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-icon-responsive"
            onClick={() => navigate('/stock-purchase/new')}
            title="New Stock Purchase"
            aria-label="New Stock Purchase"
          >
            <span className="btn-icon" aria-hidden="true">➕</span>
            <span className="btn-label">New</span>
          </button>
        </div>
      </div>

      {purchases.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🛒</div>
          <p>No stock purchases recorded yet.</p>
        </div>
      ) : filteredPurchases.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <p>No purchases found matching your search.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="table table-cards">
            <thead>
              <tr>
                <th>Date</th>
                <th>Invoice Number</th>
                <th>Supplier Name</th>
                <th>Total Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPurchases.map((purchase) => (
                <tr key={purchase.id} className="card-row">
                  <td className="td-main" data-label="Invoice">
                    <div className="card-title-text">
                      <span className="card-title">{purchase.invoiceNumber}</span>
                      <span className="card-sub">{purchase.supplierName} · {new Date(purchase.date).toLocaleDateString()}</span>
                    </div>
                  </td>
                  <td data-label="Total">PKR {purchase.totalAmount.toFixed(2)}</td>
                  <td className="td-actions" data-label="Actions">{renderMenu(purchase)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default StockPurchase
