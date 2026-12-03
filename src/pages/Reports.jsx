import React, { useEffect, useMemo, useState } from 'react'
import {
  getItems,
  getSales,
  getSaleReturns,
  getPurchases,
  getStockReturns,
  getSettingsSync,
} from '../utils/storage'
import '../App.css'

const toDateInput = (date) => {
  const d = new Date(date)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

const startOfDay = (value) => {
  const d = new Date(value)
  d.setHours(0, 0, 0, 0)
  return d
}

const endOfDay = (value) => {
  const d = new Date(value)
  d.setHours(23, 59, 59, 999)
  return d
}

const startOfWeek = (date) => {
  const d = startOfDay(date)
  const day = d.getDay() // 0 Sun
  const diff = day === 0 ? 6 : day - 1 // Monday start
  d.setDate(d.getDate() - diff)
  return d
}

const formatMoney = (n) => `PKR ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'week', label: 'This Week' },
  { id: 'lastWeek', label: 'Last Week' },
  { id: 'month', label: 'This Month' },
  { id: 'lastMonth', label: 'Last Month' },
  { id: 'custom', label: 'Custom' },
]

function getPresetRange(presetId) {
  const now = new Date()
  const today = startOfDay(now)

  if (presetId === 'today') {
    return { from: toDateInput(today), to: toDateInput(today) }
  }
  if (presetId === 'yesterday') {
    const y = new Date(today)
    y.setDate(y.getDate() - 1)
    return { from: toDateInput(y), to: toDateInput(y) }
  }
  if (presetId === 'week') {
    return { from: toDateInput(startOfWeek(today)), to: toDateInput(today) }
  }
  if (presetId === 'lastWeek') {
    const thisWeekStart = startOfWeek(today)
    const lastWeekEnd = new Date(thisWeekStart)
    lastWeekEnd.setDate(lastWeekEnd.getDate() - 1)
    const lastWeekStart = startOfWeek(lastWeekEnd)
    return { from: toDateInput(lastWeekStart), to: toDateInput(lastWeekEnd) }
  }
  if (presetId === 'month') {
    const from = new Date(today.getFullYear(), today.getMonth(), 1)
    return { from: toDateInput(from), to: toDateInput(today) }
  }
  if (presetId === 'lastMonth') {
    const from = new Date(today.getFullYear(), today.getMonth() - 1, 1)
    const to = new Date(today.getFullYear(), today.getMonth(), 0)
    return { from: toDateInput(from), to: toDateInput(to) }
  }
  return null
}

function inRange(dateStr, from, to) {
  if (!dateStr) return false
  const d = startOfDay(dateStr)
  return d >= startOfDay(from) && d <= endOfDay(to)
}

function Reports() {
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [sales, setSales] = useState([])
  const [saleReturns, setSaleReturns] = useState([])
  const [purchases, setPurchases] = useState([])
  const [stockReturns, setStockReturns] = useState([])
  const [preset, setPreset] = useState('month')
  const initial = getPresetRange('month')
  const [fromDate, setFromDate] = useState(initial.from)
  const [toDate, setToDate] = useState(initial.to)
  const [expandedItemId, setExpandedItemId] = useState(null)
  const [expandedDay, setExpandedDay] = useState(null)
  const [itemSearch, setItemSearch] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const toggleItemRow = (id) => {
    setExpandedItemId((current) => (current === id ? null : id))
  }

  const toggleDayRow = (date) => {
    setExpandedDay((current) => (current === date ? null : date))
  }

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const [loadedItems, loadedSales, loadedSaleReturns, loadedPurchases, loadedStockReturns] = await Promise.all([
        getItems(),
        getSales(),
        getSaleReturns(),
        getPurchases(),
        getStockReturns(),
      ])
      if (cancelled) return
      setItems(loadedItems)
      setSales(loadedSales)
      setSaleReturns(loadedSaleReturns)
      setPurchases(loadedPurchases)
      setStockReturns(loadedStockReturns)
      setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [])

  const applyPreset = (id) => {
    setPreset(id)
    const range = getPresetRange(id)
    if (range) {
      setFromDate(range.from)
      setToDate(range.to)
    }
  }

  const itemMap = useMemo(() => {
    const map = {}
    items.forEach(item => { map[item.id] = item })
    return map
  }, [items])

  const report = useMemo(() => {
    const filteredSales = sales.filter(s => inRange(s.date, fromDate, toDate))
    const filteredSaleReturns = saleReturns.filter(s => inRange(s.date, fromDate, toDate))
    const filteredPurchases = purchases.filter(s => inRange(s.date, fromDate, toDate))
    const filteredStockReturns = stockReturns.filter(s => inRange(s.date, fromDate, toDate))

    const salesRevenue = filteredSales.reduce((sum, s) => sum + (Number(s.totalAmount) || 0), 0)
    const saleReturnAmount = filteredSaleReturns.reduce((sum, s) => sum + (Number(s.totalAmount) || 0), 0)
    const purchaseAmount = filteredPurchases.reduce((sum, s) => sum + (Number(s.totalAmount) || 0), 0)
    const stockReturnAmount = filteredStockReturns.reduce((sum, s) => sum + (Number(s.totalAmount) || 0), 0)

    const netSales = salesRevenue - saleReturnAmount
    const netPurchases = purchaseAmount - stockReturnAmount

    // Profit using catalog purchase price as cost for sold qty (net of sale returns)
    const soldQty = {}
    filteredSales.forEach(sale => {
      (sale.items || []).forEach(line => {
        soldQty[line.itemId] = (soldQty[line.itemId] || 0) + (Number(line.quantity) || 0)
      })
    })
    filteredSaleReturns.forEach(ret => {
      (ret.items || []).forEach(line => {
        soldQty[line.itemId] = (soldQty[line.itemId] || 0) - (Number(line.quantity) || 0)
      })
    })

    let cogs = 0
    let salesAtSalePrice = 0
    const itemRows = []

    Object.entries(soldQty).forEach(([itemId, qty]) => {
      if (!qty) return
      const item = itemMap[itemId]
      const purchasePrice = item ? Number(item.purchasePrice) || 0 : 0
      const salePrice = item ? Number(item.salePrice) || 0 : 0
      const cost = purchasePrice * qty
      const revenue = salePrice * qty
      cogs += cost
      salesAtSalePrice += revenue
      itemRows.push({
        itemId,
        name: item?.name || 'Unknown Item',
        code: item?.code || '—',
        category: item?.category || '',
        qty,
        purchasePrice,
        salePrice,
        cost,
        revenue,
        profit: revenue - cost,
      })
    })

    itemRows.sort((a, b) => b.profit - a.profit)

    const grossProfit = netSales - cogs
    const margin = netSales > 0 ? (grossProfit / netSales) * 100 : 0

    // Daily breakdown
    const dayMap = {}
    const bump = (date, key, amount) => {
      if (!dayMap[date]) {
        dayMap[date] = { date, sales: 0, saleReturns: 0, purchases: 0, stockReturns: 0 }
      }
      dayMap[date][key] += amount
    }
    filteredSales.forEach(s => bump(s.date, 'sales', Number(s.totalAmount) || 0))
    filteredSaleReturns.forEach(s => bump(s.date, 'saleReturns', Number(s.totalAmount) || 0))
    filteredPurchases.forEach(s => bump(s.date, 'purchases', Number(s.totalAmount) || 0))
    filteredStockReturns.forEach(s => bump(s.date, 'stockReturns', Number(s.totalAmount) || 0))

    const daily = Object.values(dayMap)
      .map(row => ({
        ...row,
        netSales: row.sales - row.saleReturns,
        netPurchases: row.purchases - row.stockReturns,
      }))
      .sort((a, b) => new Date(b.date) - new Date(a.date))

    return {
      filteredSales,
      filteredSaleReturns,
      filteredPurchases,
      filteredStockReturns,
      salesRevenue,
      saleReturnAmount,
      purchaseAmount,
      stockReturnAmount,
      netSales,
      netPurchases,
      cogs,
      salesAtSalePrice,
      grossProfit,
      margin,
      itemRows,
      daily,
      invoiceCount: filteredSales.length,
      purchaseCount: filteredPurchases.length,
    }
  }, [sales, saleReturns, purchases, stockReturns, fromDate, toDate, itemMap])

  const handlePrint = () => {
    const brand = getSettingsSync()
    const topItems = report.itemRows.slice(0, 15)
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Business Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 16px; color: #222; font-size: 13px; }
            h1 { margin: 0 0 4px; font-size: 20px; }
            .meta { color: #555; margin-bottom: 14px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px; }
            .card { border: 1px solid #ddd; border-radius: 8px; padding: 10px; }
            .card b { display: block; font-size: 16px; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background: #f5f5f5; }
            .right { text-align: right; }
          </style>
        </head>
        <body>
          <h1>${brand.brandName} — Business Report</h1>
          <div class="meta">Period: ${fromDate} to ${toDate}</div>
          <div class="grid">
            <div class="card">Net Sales (Sale Bills)<b>${formatMoney(report.netSales)}</b></div>
            <div class="card">Net Purchases (Purchase Bills)<b>${formatMoney(report.netPurchases)}</b></div>
            <div class="card">COGS (Purchase Price × Sold Qty)<b>${formatMoney(report.cogs)}</b></div>
            <div class="card">Gross Profit<b>${formatMoney(report.grossProfit)}</b></div>
          </div>
          <h3>Top Items by Profit</h3>
          <table>
            <thead>
              <tr>
                <th>Item</th><th>Qty</th><th class="right">Cost</th><th class="right">Revenue*</th><th class="right">Profit*</th>
              </tr>
            </thead>
            <tbody>
              ${topItems.map(row => `
                <tr>
                  <td>${row.code} — ${row.name}</td>
                  <td>${row.qty}</td>
                  <td class="right">${formatMoney(row.cost)}</td>
                  <td class="right">${formatMoney(row.revenue)}</td>
                  <td class="right">${formatMoney(row.profit)}</td>
                </tr>
              `).join('') || '<tr><td colspan="5">No sold items in this period</td></tr>'}
            </tbody>
          </table>
          <p style="margin-top:12px;color:#666;font-size:11px;">* Item revenue/profit estimated from current item sale/purchase prices × net sold qty.</p>
          <script>window.onload = () => window.print()</script>
        </body>
      </html>
    `
    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(html)
    win.document.close()
  }

  const filteredItemRows = useMemo(() => {
    const q = itemSearch.trim().toLowerCase()
    if (!q) return report.itemRows
    return report.itemRows.filter((row) =>
      row.name.toLowerCase().includes(q) ||
      row.code.toLowerCase().includes(q) ||
      (row.category && row.category.toLowerCase().includes(q))
    )
  }, [report.itemRows, itemSearch])

  const maxDailySales = useMemo(
    () => Math.max(...report.daily.map(d => d.netSales), 1),
    [report.daily]
  )

  if (loading) {
    return (
      <div className="page-container">
        <div className="empty-state"><p>Loading reports...</p></div>
      </div>
    )
  }

  return (
    <div className="page-container reports-page">
      <div className="page-header">
        <h1 className="page-title">
          <span className="title-full">Business Reports</span>
          <span className="title-short">Reports</span>
        </h1>
        <div className="page-toolbar">
          <div className="page-header-actions report-header-actions">
            <button
              type="button"
              className={`btn btn-secondary btn-icon-responsive${filtersOpen ? ' is-active' : ''}`}
              onClick={() => setFiltersOpen((open) => !open)}
              title="Filters"
              aria-label="Filters"
              aria-expanded={filtersOpen}
            >
              <span className="btn-icon" aria-hidden="true">🔎</span>
              <span className="btn-label">Filter</span>
            </button>
            <button type="button" className="btn btn-secondary btn-icon-responsive" onClick={handlePrint} title="Print Report" aria-label="Print Report">
              <span className="btn-icon" aria-hidden="true">🖨️</span>
              <span className="btn-label">Print</span>
            </button>
          </div>
        </div>
      </div>

      {filtersOpen && (
        <section className="report-filters">
          <div className="report-filters-head">
            <strong>Report Filters</strong>
            <button type="button" className="search-clear" onClick={() => setFiltersOpen(false)} title="Close" aria-label="Close filters">
              ✕
            </button>
          </div>
          <div className="report-date-row report-filter-row">
            <div className="pos-field">
              <label>Period</label>
              <select
                className="form-input"
                value={preset}
                onChange={(e) => applyPreset(e.target.value)}
              >
                {PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="pos-field">
              <label>From</label>
              <input
                type="date"
                className="form-input"
                value={fromDate}
                onChange={(e) => {
                  setPreset('custom')
                  setFromDate(e.target.value)
                }}
              />
            </div>
            <div className="pos-field">
              <label>To</label>
              <input
                type="date"
                className="form-input"
                value={toDate}
                onChange={(e) => {
                  setPreset('custom')
                  setToDate(e.target.value)
                }}
              />
            </div>
          </div>
          <div className="report-filter-summary">
            {PRESETS.find((p) => p.id === preset)?.label || 'Custom'} · {fromDate} → {toDate}
          </div>
        </section>
      )}

      <section className="report-kpi-grid">
        <article className="report-kpi sales">
          <span>Sale Bills (Gross)</span>
          <strong>{formatMoney(report.salesRevenue)}</strong>
          <small>{report.invoiceCount} invoices</small>
        </article>
        <article className="report-kpi danger">
          <span>Sale Returns</span>
          <strong>{formatMoney(report.saleReturnAmount)}</strong>
          <small>{report.filteredSaleReturns.length} returns</small>
        </article>
        <article className="report-kpi accent">
          <span>Net Sales</span>
          <strong>{formatMoney(report.netSales)}</strong>
          <small>Sales − Sale Returns</small>
        </article>
        <article className="report-kpi purchase">
          <span>Purchase Bills (Gross)</span>
          <strong>{formatMoney(report.purchaseAmount)}</strong>
          <small>{report.purchaseCount} invoices</small>
        </article>
        <article className="report-kpi warn">
          <span>Purchase Returns</span>
          <strong>{formatMoney(report.stockReturnAmount)}</strong>
          <small>{report.filteredStockReturns.length} returns</small>
        </article>
        <article className="report-kpi muted">
          <span>Net Purchases</span>
          <strong>{formatMoney(report.netPurchases)}</strong>
          <small>Purchases − Purchase Returns</small>
        </article>
        <article className="report-kpi cogs">
          <span>COGS (Purchase Price)</span>
          <strong>{formatMoney(report.cogs)}</strong>
          <small>Sold qty × item purchase price</small>
        </article>
        <article className={`report-kpi profit ${report.grossProfit >= 0 ? 'up' : 'down'}`}>
          <span>Gross Profit</span>
          <strong>{formatMoney(report.grossProfit)}</strong>
          <small>Margin {report.margin.toFixed(1)}%</small>
        </article>
      </section>

      <section className="report-panels">
        <div className="report-panel">
          <div className="report-panel-header">
            <h2>Profit Snapshot</h2>
            <span>{fromDate} → {toDate}</span>
          </div>
          <div className="report-formula">
            <div><label>Net Sales</label><b>{formatMoney(report.netSales)}</b></div>
            <div className="op">−</div>
            <div><label>COGS</label><b>{formatMoney(report.cogs)}</b></div>
            <div className="op">=</div>
            <div className={report.grossProfit >= 0 ? 'good' : 'bad'}>
              <label>Profit</label><b>{formatMoney(report.grossProfit)}</b>
            </div>
          </div>
          <p className="report-note">
            Sale/Purchase bill totals come from invoices. Profit uses each item’s purchase price × net sold quantity
            (sales qty − sale return qty) in the selected period.
          </p>
        </div>

        <div className="report-panel">
          <div className="report-panel-header">
            <h2>Daily Trend</h2>
          </div>
          {report.daily.length === 0 ? (
            <div className="empty-state" style={{ padding: '1.5rem' }}>
              <p>No transactions in this period.</p>
            </div>
          ) : (
            <div className="report-bars">
              {report.daily.slice(0, 14).map(day => (
                <div key={day.date} className="report-bar-row">
                  <div className="report-bar-label">
                    <strong>{new Date(day.date).toLocaleDateString()}</strong>
                    <span>{formatMoney(day.netSales)}</span>
                  </div>
                  <div className="report-bar-track">
                    <div
                      className="report-bar-fill"
                      style={{ width: `${Math.max(4, (day.netSales / maxDailySales) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="report-panel">
        <div className="report-panel-header">
          <h2>Item-wise Profit</h2>
          <span>{filteredItemRows.length} products</span>
        </div>
        {report.itemRows.length === 0 ? (
          <div className="empty-state" style={{ padding: '1.5rem' }}>
            <p>No sold items in this period.</p>
          </div>
        ) : (
          <>
            <div className="search-field report-item-search">
              <input
                type="text"
                className="form-input"
                placeholder="Search product by name, code, category..."
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
              />
              {itemSearch && (
                <button type="button" className="search-clear" onClick={() => setItemSearch('')} title="Clear">
                  ✕
                </button>
              )}
            </div>
            {filteredItemRows.length === 0 ? (
              <div className="empty-state" style={{ padding: '1.5rem' }}>
                <p>No products match your search.</p>
              </div>
            ) : (
              <div className="table-container report-scroll">
                <table className="table table-cards accordion-cards report-item-cards">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Qty</th>
                      <th>Purchase</th>
                      <th>Sale</th>
                      <th>Cost</th>
                      <th>Revenue</th>
                      <th>Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItemRows.map((row) => {
                      const isExpanded = expandedItemId === row.itemId
                      const profitColor = row.profit >= 0 ? '#059669' : '#dc2626'
                      return (
                        <tr
                          key={row.itemId}
                          className={`card-row${isExpanded ? ' is-expanded' : ''}`}
                          onClick={() => toggleItemRow(row.itemId)}
                        >
                          <td className="td-main" data-label="Item">
                            <div className="card-title-text">
                              <span className="card-title">
                                {row.name}
                                <span className={`card-expand-chevron${isExpanded ? ' open' : ''}`} aria-hidden="true">▾</span>
                              </span>
                              <span className="card-sub">
                                {row.code}{row.category ? ` · ${row.category}` : ''}
                                <span className="card-stock-hint" style={{ color: profitColor }}>
                                  {' · '}{formatMoney(row.profit)}
                                </span>
                              </span>
                            </div>
                          </td>
                          <td className="td-detail" data-label="Qty">{row.qty}</td>
                          <td className="td-detail" data-label="Purchase">{formatMoney(row.purchasePrice)}</td>
                          <td className="td-detail" data-label="Sale">{formatMoney(row.salePrice)}</td>
                          <td className="td-detail" data-label="Cost">{formatMoney(row.cost)}</td>
                          <td className="td-detail" data-label="Revenue">{formatMoney(row.revenue)}</td>
                          <td className="td-detail" data-label="Profit" style={{ fontWeight: 700, color: profitColor }}>
                            {formatMoney(row.profit)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      <section className="report-panel">
        <div className="report-panel-header">
          <h2>Daily Breakdown</h2>
          <span>{report.daily.length} days</span>
        </div>
        {report.daily.length === 0 ? (
          <div className="empty-state" style={{ padding: '1.5rem' }}>
            <p>No daily data.</p>
          </div>
        ) : (
          <div className="table-container report-scroll">
            <table className="table table-cards accordion-cards report-day-cards">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Sales</th>
                  <th>Sale Returns</th>
                  <th>Purchases</th>
                  <th>Purchase Returns</th>
                  <th>Net Sales</th>
                </tr>
              </thead>
              <tbody>
                {report.daily.map((day) => {
                  const isExpanded = expandedDay === day.date
                  return (
                    <tr
                      key={day.date}
                      className={`card-row${isExpanded ? ' is-expanded' : ''}`}
                      onClick={() => toggleDayRow(day.date)}
                    >
                      <td className="td-main" data-label="Date">
                        <div className="card-title-text">
                          <span className="card-title">
                            {new Date(day.date).toLocaleDateString()}
                            <span className={`card-expand-chevron${isExpanded ? ' open' : ''}`} aria-hidden="true">▾</span>
                          </span>
                          <span className="card-sub">Net sales {formatMoney(day.netSales)}</span>
                        </div>
                      </td>
                      <td className="td-detail" data-label="Sales">{formatMoney(day.sales)}</td>
                      <td className="td-detail" data-label="Sale Returns">{formatMoney(day.saleReturns)}</td>
                      <td className="td-detail" data-label="Purchases">{formatMoney(day.purchases)}</td>
                      <td className="td-detail" data-label="Purchase Returns">{formatMoney(day.stockReturns)}</td>
                      <td className="td-detail" data-label="Net Sales">{formatMoney(day.netSales)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default Reports
