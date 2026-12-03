import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getSales } from '../utils/storage'
import { printSaleInvoice } from '../utils/printSaleInvoice'
import RowActionMenu from '../components/RowActionMenu'
import '../App.css'

function Sale() {
  const navigate = useNavigate()
  const [sales, setSales] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [openMenuId, setOpenMenuId] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const loadedSales = await getSales()
    setSales(loadedSales)
  }

  const handleViewSale = (sale) => {
    setOpenMenuId(null)
    navigate(`/sale/${sale.id}`)
  }

  const handleEditSale = (sale) => {
    setOpenMenuId(null)
    navigate(`/sale/${sale.id}/edit`)
  }

  const handlePrintSale = (sale) => {
    setOpenMenuId(null)
    printSaleInvoice(sale)
  }

  const filteredSales = sales.filter(sale => {
    const searchLower = searchTerm.toLowerCase()
    return (
      sale.invoiceNumber.toLowerCase().includes(searchLower) ||
      sale.customerName.toLowerCase().includes(searchLower) ||
      sale.date.toLowerCase().includes(searchLower) ||
      sale.items.some(item =>
        item.itemName.toLowerCase().includes(searchLower) ||
        item.itemCode.toLowerCase().includes(searchLower)
      )
    )
  })

  const renderMenu = (sale) => (
    <RowActionMenu
      open={openMenuId === sale.id}
      onToggle={() => setOpenMenuId(openMenuId === sale.id ? null : sale.id)}
      onClose={() => setOpenMenuId(null)}
      items={[
        { key: 'view', icon: '👁️', label: 'View', onClick: () => handleViewSale(sale) },
        { key: 'edit', icon: '✏️', label: 'Edit', onClick: () => handleEditSale(sale) },
        { key: 'print', icon: '🖨️', label: 'Print', onClick: () => handlePrintSale(sale) },
      ]}
    />
  )

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Sale</h1>
        <div className="page-toolbar">
          <div className="search-field">
            <input
              type="text"
              className="form-input"
              placeholder="Search by invoice, customer, date, or items..."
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
          <button
            type="button"
            className="btn btn-primary btn-icon-responsive"
            onClick={() => navigate('/sale/new')}
            title="New Sale"
            aria-label="New Sale"
          >
            <span className="btn-icon" aria-hidden="true">➕</span>
            <span className="btn-label">New</span>
          </button>
        </div>
      </div>

      {sales.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">💰</div>
          <p>No sales recorded yet. Create your first sale.</p>
        </div>
      ) : filteredSales.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <p>No sales found matching your search.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="table table-cards">
            <thead>
              <tr>
                <th>Date</th>
                <th>Invoice Number</th>
                <th>Customer Name</th>
                <th>Total Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredSales.map((sale) => (
                <tr key={sale.id} className="card-row">
                  <td className="td-main" data-label="Invoice">
                    <div className="card-title-text">
                      <span className="card-title">{sale.invoiceNumber}</span>
                      <span className="card-sub">{sale.customerName} · {new Date(sale.date).toLocaleDateString()}</span>
                    </div>
                  </td>
                  <td data-label="Total">PKR {sale.totalAmount.toFixed(2)}</td>
                  <td className="td-actions" data-label="Actions">
                    {renderMenu(sale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Sale
