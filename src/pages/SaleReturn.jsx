import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getSaleReturns } from '../utils/storage'
import { printSaleReturn } from '../utils/printSaleReturn'
import RowActionMenu from '../components/RowActionMenu'
import '../App.css'

function SaleReturn() {
  const navigate = useNavigate()
  const [saleReturns, setSaleReturns] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [openMenuId, setOpenMenuId] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const loadedList = await getSaleReturns()
    setSaleReturns(loadedList)
  }

  const filteredReturns = saleReturns.filter(return_ => {
    const searchLower = searchTerm.toLowerCase()
    return (
      return_.returnNumber.toLowerCase().includes(searchLower) ||
      return_.customerName.toLowerCase().includes(searchLower) ||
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
        { key: 'view', icon: '👁️', label: 'View', onClick: () => { setOpenMenuId(null); navigate(`/sale-return/${return_.id}`) } },
        { key: 'edit', icon: '✏️', label: 'Edit', onClick: () => { setOpenMenuId(null); navigate(`/sale-return/${return_.id}/edit`) } },
        { key: 'print', icon: '🖨️', label: 'Print', onClick: () => { setOpenMenuId(null); printSaleReturn(return_) } },
      ]}
    />
  )

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Sale Return</h1>
        <div className="page-toolbar">
          <div className="search-field">
            <input
              type="text"
              className="form-input"
              placeholder="Search by return number, customer, date, or items..."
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
            onClick={() => navigate('/sale-return/new')}
            title="New Sale Return"
            aria-label="New Sale Return"
          >
            <span className="btn-icon" aria-hidden="true">➕</span>
            <span className="btn-label">New</span>
          </button>
        </div>
      </div>

      {saleReturns.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔄</div>
          <p>No sale returns recorded yet.</p>
        </div>
      ) : filteredReturns.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <p>No sale returns found matching your search.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="table table-cards">
            <thead>
              <tr>
                <th>Date</th>
                <th>Return Number</th>
                <th>Customer Name</th>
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
                      <span className="card-sub">{return_.customerName} · {new Date(return_.date).toLocaleDateString()}</span>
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

export default SaleReturn
