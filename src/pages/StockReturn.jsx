import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getStockReturns } from '../utils/storage'
import { printStockReturn } from '../utils/printStockReturn'
import RowActionMenu from '../components/RowActionMenu'
import '../App.css'

function StockReturn() {
  const navigate = useNavigate()
  const [stockReturns, setStockReturns] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [openMenuId, setOpenMenuId] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const loadedList = await getStockReturns()
    setStockReturns(loadedList)
  }

  const filteredReturns = stockReturns.filter(return_ => {
    const searchLower = searchTerm.toLowerCase()
    return (
      return_.returnNumber.toLowerCase().includes(searchLower) ||
      return_.supplierName.toLowerCase().includes(searchLower) ||
      return_.date.toLowerCase().includes(searchLower) ||
      return_.items.some(item =>
        item.itemName.toLowerCase().includes(searchLower) ||
        item.itemCode.toLowerCase().includes(searchLower)
      )
    )
  })

  const renderMenu = (return_) => (
    <RowActionMenu
      open={openMenuId === return_.id}
      onToggle={() => setOpenMenuId(openMenuId === return_.id ? null : return_.id)}
      onClose={() => setOpenMenuId(null)}
      items={[
        { key: 'view', icon: '👁️', label: 'View', onClick: () => { setOpenMenuId(null); navigate(`/stock-return/${return_.id}`) } },
        { key: 'edit', icon: '✏️', label: 'Edit', onClick: () => { setOpenMenuId(null); navigate(`/stock-return/${return_.id}/edit`) } },
        { key: 'print', icon: '🖨️', label: 'Print', onClick: () => { setOpenMenuId(null); printStockReturn(return_) } },
      ]}
    />
  )

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Stock Return</h1>
        <div className="page-toolbar">
          <div className="search-field">
            <input
              type="text"
              className="form-input"
              placeholder="Search by return number, supplier, date, or items..."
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
            onClick={() => navigate('/stock-return/new')}
            title="New Stock Return"
            aria-label="New Stock Return"
          >
            <span className="btn-icon" aria-hidden="true">➕</span>
            <span className="btn-label">New</span>
          </button>
        </div>
      </div>

      {stockReturns.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">↩️</div>
          <p>No stock returns recorded yet.</p>
        </div>
      ) : filteredReturns.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <p>No stock returns found matching your search.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="table table-cards">
            <thead>
              <tr>
                <th>Date</th>
                <th>Return Number</th>
                <th>Supplier Name</th>
                <th>Total Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredReturns.map((return_) => (
                <tr key={return_.id} className="card-row">
                  <td className="td-main" data-label="Return">
                    <div className="card-title-text">
                      <span className="card-title">{return_.returnNumber}</span>
                      <span className="card-sub">{return_.supplierName} · {new Date(return_.date).toLocaleDateString()}</span>
                    </div>
                  </td>
                  <td data-label="Total">PKR {return_.totalAmount?.toFixed(2) || '0.00'}</td>
                  <td className="td-actions" data-label="Actions">{renderMenu(return_)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default StockReturn
