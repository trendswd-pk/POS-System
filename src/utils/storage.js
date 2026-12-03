// Storage utility functions for POS System with Supabase integration
import { supabase } from './supabase'

// Check if Supabase is configured
const isSupabaseConfigured = () => {
  try {
    const hasUrl = import.meta.env.VITE_SUPABASE_URL
    const hasKey = import.meta.env.VITE_SUPABASE_ANON_KEY
    const hasClient = supabase !== null && supabase !== undefined
    
    if (!hasUrl || !hasKey) {
      console.log('Supabase not configured: Missing environment variables')
      return false
    }
    
    if (!hasClient) {
      console.log('Supabase not configured: Client not initialized')
      return false
    }
    
    return true
  } catch (error) {
    console.error('Error checking Supabase configuration:', error)
    return false
  }
}

// ==================== ITEMS ====================
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const isUuid = (value) => typeof value === 'string' && UUID_RE.test(value)

const mapItemRow = (item) => ({
  id: item.id,
  code: item.code,
  name: item.name,
  category: item.category || '',
  purchasePrice: parseFloat(item.purchase_price) || 0,
  salePrice: parseFloat(item.sale_price) || 0,
  createdAt: item.created_at,
  updatedAt: item.updated_at,
})

const toItemRow = (item, { includeId = true } = {}) => {
  const row = {
    code: item.code,
    name: item.name,
    category: item.category || '',
    purchase_price: parseFloat(item.purchasePrice) || 0,
    sale_price: parseFloat(item.salePrice) || 0,
    updated_at: new Date().toISOString(),
  }
  if (includeId && isUuid(item.id)) {
    row.id = item.id
  }
  return row
}

const DOCUMENT_ITEM_TABLES = [
  'sales',
  'sale_returns',
  'stock_purchases',
  'stock_returns',
]

const syncLineItemsWithCatalog = (lines, itemsById, itemsByCode) => {
  let changed = false
  const nextLines = (lines || []).map((line) => {
    let catalog = line.itemId ? itemsById[line.itemId] : null
    if (!catalog && line.itemCode) {
      catalog = itemsByCode[String(line.itemCode).toLowerCase()]
    }
    if (!catalog) return line

    const next = {
      ...line,
      itemId: catalog.id,
      itemName: catalog.name,
      itemCode: catalog.code,
    }
    if (
      next.itemId !== line.itemId ||
      next.itemName !== line.itemName ||
      next.itemCode !== line.itemCode
    ) {
      changed = true
    }
    return next
  })
  return { changed, nextLines }
}

let itemLinkRepairPromise = null

/** Re-link sales/purchases/returns lines to current item IDs (by id or code) and refresh names. */
export const repairItemDocumentLinks = async ({ force = false } = {}) => {
  if (!isSupabaseConfigured()) return { updated: 0 }
  if (!force && itemLinkRepairPromise) return itemLinkRepairPromise

  itemLinkRepairPromise = (async () => {
    const items = await getItems()
    const itemsById = {}
    const itemsByCode = {}
    items.forEach((item) => {
      itemsById[item.id] = item
      if (item.code) itemsByCode[String(item.code).toLowerCase()] = item
    })

    let updated = 0
    for (const table of DOCUMENT_ITEM_TABLES) {
      const { data, error } = await supabase.from(table).select('id, items')
      if (error) {
        console.error(`Error loading ${table} for item link repair:`, error)
        continue
      }

      for (const row of data || []) {
        const { changed, nextLines } = syncLineItemsWithCatalog(row.items, itemsById, itemsByCode)
        if (!changed) continue

        const { error: updateError } = await supabase
          .from(table)
          .update({ items: nextLines, updated_at: new Date().toISOString() })
          .eq('id', row.id)

        if (updateError) {
          console.error(`Error repairing ${table} row ${row.id}:`, updateError)
        } else {
          updated += 1
        }
      }
    }

    if (updated > 0) {
      console.log(`Repaired item links on ${updated} document(s)`)
    }
    return { updated }
  })()

  try {
    return await itemLinkRepairPromise
  } catch (error) {
    itemLinkRepairPromise = null
    throw error
  }
}

/** Keep denormalized itemName/itemCode in bills in sync after an item edit. */
export const syncItemDetailsInDocuments = async (itemId, name, code) => {
  if (!isSupabaseConfigured() || !isUuid(itemId)) return

  for (const table of DOCUMENT_ITEM_TABLES) {
    const { data, error } = await supabase.from(table).select('id, items')
    if (error) {
      console.error(`Error loading ${table} for item sync:`, error)
      continue
    }

    for (const row of data || []) {
      let changed = false
      const nextLines = (row.items || []).map((line) => {
        if (line.itemId !== itemId) return line
        if (line.itemName === name && line.itemCode === code) return line
        changed = true
        return { ...line, itemName: name, itemCode: code }
      })
      if (!changed) continue

      const { error: updateError } = await supabase
        .from(table)
        .update({ items: nextLines, updated_at: new Date().toISOString() })
        .eq('id', row.id)

      if (updateError) {
        console.error(`Error syncing item details on ${table}:`, updateError)
      }
    }
  }
}

export const getItems = async () => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Please configure Supabase to use the application.')
    return []
  }
  
  try {
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching items:', error)
      return []
    }
    
    return (data || []).map(mapItemRow)
  } catch (error) {
    console.error('Error in getItems:', error)
    return []
  }
}

/** Create or update a single item while preserving its UUID (keeps sales/stock links). */
export const upsertItem = async (item) => {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase not configured. Please configure Supabase to use the application.')
  }

  const isUpdate = isUuid(item.id)
  const row = toItemRow(item, { includeId: isUpdate })

  const query = isUpdate
    ? supabase.from('items').upsert(row, { onConflict: 'id' }).select().single()
    : supabase.from('items').insert(row).select().single()

  const { data, error } = await query
  if (error) {
    console.error('Error upserting item:', error)
    throw error
  }

  const saved = mapItemRow(data)
  if (isUpdate) {
    await syncItemDetailsInDocuments(saved.id, saved.name, saved.code)
  }
  return saved
}

export const deleteItem = async (id) => {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase not configured. Please configure Supabase to use the application.')
  }

  const { error } = await supabase.from('items').delete().eq('id', id)
  if (error) {
    console.error('Error deleting item:', error)
    throw error
  }
}

export const saveItems = async (items) => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Cannot save items.')
    throw new Error('Supabase not configured. Please configure Supabase to use the application.')
  }
  
  try {
    console.log('Saving items to Supabase...', items.length, 'items')

    const { data: existingRows, error: existingError } = await supabase
      .from('items')
      .select('id')

    if (existingError) {
      console.error('Error fetching existing items:', existingError)
      throw existingError
    }

    const existingIds = new Set((existingRows || []).map((row) => row.id))
    const keepIds = new Set()
    const toUpsert = []
    const toInsert = []

    items.forEach((item) => {
      if (isUuid(item.id)) {
        keepIds.add(item.id)
        toUpsert.push(toItemRow(item, { includeId: true }))
      } else {
        toInsert.push(toItemRow(item, { includeId: false }))
      }
    })

    const toDelete = [...existingIds].filter((id) => !keepIds.has(id))
    if (toDelete.length > 0) {
      const { error: deleteError } = await supabase
        .from('items')
        .delete()
        .in('id', toDelete)

      if (deleteError) {
        console.error('Error deleting removed items:', deleteError)
        throw deleteError
      }
    }

    if (toUpsert.length > 0) {
      const { error: upsertError } = await supabase
        .from('items')
        .upsert(toUpsert, { onConflict: 'id' })

      if (upsertError) {
        console.error('Error upserting items:', upsertError)
        throw upsertError
      }
    }

    if (toInsert.length > 0) {
      const { error: insertError } = await supabase
        .from('items')
        .insert(toInsert)

      if (insertError) {
        console.error('Error inserting items:', insertError)
        throw insertError
      }
    }

    console.log('✅ Items saved to Supabase successfully (IDs preserved)')
  } catch (error) {
    console.error('Error in saveItems:', error)
    throw error
  }
}

// ==================== STOCK PURCHASES ====================
export const getPurchases = async () => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Please configure Supabase to use the application.')
    return []
  }
  
  try {
    const { data, error } = await supabase
      .from('stock_purchases')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching purchases:', error)
      return []
    }
    
    return data.map(purchase => ({
      id: purchase.id,
      invoiceNumber: purchase.invoice_number,
      supplierName: purchase.supplier_name,
      date: purchase.date,
      narration: purchase.narration || '',
      items: purchase.items || [],
      totalAmount: parseFloat(purchase.total_amount) || 0,
      createdAt: purchase.created_at,
      updatedAt: purchase.updated_at
    }))
  } catch (error) {
    console.error('Error in getPurchases:', error)
    return []
  }
}

export const savePurchases = async (purchases) => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Cannot save purchases.')
    throw new Error('Supabase not configured. Please configure Supabase to use the application.')
  }
  
  try {
    // Delete all and insert new
    const { error: deleteError } = await supabase
      .from('stock_purchases')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')
    
    if (deleteError) {
      console.error('Error deleting purchases:', deleteError)
      throw deleteError
    }
    
    const purchasesToInsert = purchases.map(purchase => ({
      invoice_number: purchase.invoiceNumber,
      supplier_name: purchase.supplierName,
      date: purchase.date,
      narration: purchase.narration || '',
      items: purchase.items || [],
      total_amount: parseFloat(purchase.totalAmount) || 0
    }))
    
    if (purchasesToInsert.length > 0) {
      const { error: insertError } = await supabase
        .from('stock_purchases')
        .insert(purchasesToInsert)
      
      if (insertError) {
        console.error('Error inserting purchases:', insertError)
        throw insertError
      }
    }
  } catch (error) {
    console.error('Error in savePurchases:', error)
    throw error
  }
}

// ==================== STOCK RETURNS ====================
export const getStockReturns = async () => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Please configure Supabase to use the application.')
    return []
  }
  
  try {
    const { data, error } = await supabase
      .from('stock_returns')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching stock returns:', error)
      return []
    }
    
    return data.map(return_ => ({
      id: return_.id,
      returnNumber: return_.return_number,
      supplierName: return_.supplier_name,
      date: return_.date,
      narration: return_.narration || '',
      items: return_.items || [],
      totalAmount: parseFloat(return_.total_amount) || 0,
      createdAt: return_.created_at,
      updatedAt: return_.updated_at
    }))
  } catch (error) {
    console.error('Error in getStockReturns:', error)
    return []
  }
}

export const saveStockReturns = async (returns) => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Cannot save stock returns.')
    throw new Error('Supabase not configured. Please configure Supabase to use the application.')
  }
  
  try {
    const { error: deleteError } = await supabase
      .from('stock_returns')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')
    
    if (deleteError) {
      console.error('Error deleting stock returns:', deleteError)
      throw deleteError
    }
    
    const returnsToInsert = returns.map(return_ => ({
      return_number: return_.returnNumber,
      supplier_name: return_.supplierName,
      date: return_.date,
      narration: return_.narration || '',
      items: return_.items || [],
      total_amount: parseFloat(return_.totalAmount) || 0
    }))
    
    if (returnsToInsert.length > 0) {
      const { error: insertError } = await supabase
        .from('stock_returns')
        .insert(returnsToInsert)
      
      if (insertError) {
        console.error('Error inserting stock returns:', insertError)
        throw insertError
      }
    }
  } catch (error) {
    console.error('Error in saveStockReturns:', error)
    throw error
  }
}

// ==================== SALES ====================
export const getSales = async () => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Please configure Supabase to use the application.')
    return []
  }
  
  try {
    const { data, error } = await supabase
      .from('sales')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching sales:', error)
      return []
    }
    
    return data.map(sale => ({
      id: sale.id,
      invoiceNumber: sale.invoice_number,
      customerName: sale.customer_name,
      date: sale.date,
      narration: sale.narration || '',
      items: sale.items || [],
      totalAmount: parseFloat(sale.total_amount) || 0,
      createdAt: sale.created_at,
      updatedAt: sale.updated_at
    }))
  } catch (error) {
    console.error('Error in getSales:', error)
    return []
  }
}

export const saveSales = async (sales) => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Cannot save sales.')
    throw new Error('Supabase not configured. Please configure Supabase to use the application.')
  }
  
  try {
    const { error: deleteError } = await supabase
      .from('sales')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')
    
    if (deleteError) {
      console.error('Error deleting sales:', deleteError)
      throw deleteError
    }
    
    const salesToInsert = sales.map(sale => ({
      invoice_number: sale.invoiceNumber,
      customer_name: sale.customerName,
      date: sale.date,
      narration: sale.narration || '',
      items: sale.items || [],
      total_amount: parseFloat(sale.totalAmount) || 0
    }))
    
    if (salesToInsert.length > 0) {
      const { error: insertError } = await supabase
        .from('sales')
        .insert(salesToInsert)
      
      if (insertError) {
        console.error('Error inserting sales:', insertError)
        throw insertError
      }
    }
  } catch (error) {
    console.error('Error in saveSales:', error)
    throw error
  }
}

// ==================== SALE RETURNS ====================
export const getSaleReturns = async () => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Please configure Supabase to use the application.')
    return []
  }
  
  try {
    const { data, error } = await supabase
      .from('sale_returns')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching sale returns:', error)
      return []
    }
    
    return data.map(return_ => ({
      id: return_.id,
      returnNumber: return_.return_number,
      customerName: return_.customer_name,
      date: return_.date,
      narration: return_.narration || '',
      items: return_.items || [],
      totalAmount: parseFloat(return_.total_amount) || 0,
      createdAt: return_.created_at,
      updatedAt: return_.updated_at
    }))
  } catch (error) {
    console.error('Error in getSaleReturns:', error)
    return []
  }
}

export const saveSaleReturns = async (returns) => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Cannot save sale returns.')
    throw new Error('Supabase not configured. Please configure Supabase to use the application.')
  }
  
  try {
    const { error: deleteError } = await supabase
      .from('sale_returns')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')
    
    if (deleteError) {
      console.error('Error deleting sale returns:', deleteError)
      throw deleteError
    }
    
    const returnsToInsert = returns.map(return_ => ({
      return_number: return_.returnNumber,
      customer_name: return_.customerName,
      date: return_.date,
      narration: return_.narration || '',
      items: return_.items || [],
      total_amount: parseFloat(return_.totalAmount) || 0
    }))
    
    if (returnsToInsert.length > 0) {
      const { error: insertError } = await supabase
        .from('sale_returns')
        .insert(returnsToInsert)
      
      if (insertError) {
        console.error('Error inserting sale returns:', insertError)
        throw insertError
      }
    }
  } catch (error) {
    console.error('Error in saveSaleReturns:', error)
    throw error
  }
}

// ==================== USERS ====================
export const getUsers = async () => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Please configure Supabase to use the application.')
    return []
  }
  
  try {
    console.log('Fetching users from Supabase...')
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching users from Supabase:', error)
      return []
    }
    
    console.log('Users fetched from Supabase:', data.length)
    return data.map(user => ({
      id: user.id,
      username: user.username,
      password: user.password,
      fullName: user.full_name,
      permissions: user.permissions || {},
      createdAt: user.created_at,
      updatedAt: user.updated_at
    }))
  } catch (error) {
    console.error('Error in getUsers:', error)
    return []
  }
}

export const saveUsers = async (users) => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Cannot save users.')
    throw new Error('Supabase not configured. Please configure Supabase to use the application.')
  }
  
  try {
    const { error: deleteError } = await supabase
      .from('users')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')
    
    if (deleteError) {
      console.error('Error deleting users:', deleteError)
      throw deleteError
    }
    
    const usersToInsert = users.map(user => ({
      username: user.username,
      password: user.password,
      full_name: user.fullName,
      permissions: user.permissions || {}
    }))
    
    if (usersToInsert.length > 0) {
      const { error: insertError } = await supabase
        .from('users')
        .insert(usersToInsert)
      
      if (insertError) {
        console.error('Error inserting users:', insertError)
        throw insertError
      }
    }
  } catch (error) {
    console.error('Error in saveUsers:', error)
    throw error
  }
}

// ==================== CURRENT USER (Still uses localStorage for session) ====================
export const getCurrentUser = () => {
  const user = localStorage.getItem('pos_current_user')
  return user ? JSON.parse(user) : null
}

export const setCurrentUser = (user) => {
  if (user) {
    localStorage.setItem('pos_current_user', JSON.stringify(user))
  } else {
    localStorage.removeItem('pos_current_user')
  }
}

// ==================== STOCK CALCULATION ====================
// Cache for stock calculations to avoid repeated database calls
let stockCache = {
  data: null,
  timestamp: 0,
  cacheDuration: 5000 // 5 seconds cache
}

const getStockData = async () => {
  const now = Date.now()
  // Return cached data if still valid
  if (stockCache.data && (now - stockCache.timestamp) < stockCache.cacheDuration) {
    return stockCache.data
  }
  
  // Fetch all data in parallel
  const [purchases, stockReturns, sales, saleReturns] = await Promise.all([
    getPurchases(),
    getStockReturns(),
    getSales(),
    getSaleReturns()
  ])
  
  // Cache the data
  stockCache = {
    data: { purchases, stockReturns, sales, saleReturns },
    timestamp: now
  }
  
  return stockCache.data
}

export const getCurrentStock = async (itemId) => {
  const { purchases, stockReturns, sales, saleReturns } = await getStockData()

  let stock = 0

  // Add purchases
  purchases.forEach(purchase => {
    purchase.items.forEach(item => {
      if (item.itemId === itemId) {
        stock += item.quantity
      }
    })
  })

  // Subtract stock returns
  stockReturns.forEach(return_ => {
    return_.items.forEach(item => {
      if (item.itemId === itemId) {
        stock -= item.quantity
      }
    })
  })

  // Subtract sales
  sales.forEach(sale => {
    sale.items.forEach(item => {
      if (item.itemId === itemId) {
        stock -= item.quantity
      }
    })
  })

  // Add sale returns
  saleReturns.forEach(return_ => {
    return_.items.forEach(item => {
      if (item.itemId === itemId) {
        stock += item.quantity
      }
    })
  })

  return stock
}

// Batch function to get stocks for multiple items at once
export const getCurrentStocksBatch = async (itemIds) => {
  const { purchases, stockReturns, sales, saleReturns } = await getStockData()
  
  const stockMap = {}
  
  // Initialize all items to 0
  itemIds.forEach(id => {
    stockMap[id] = 0
  })

  // Add purchases
  purchases.forEach(purchase => {
    purchase.items.forEach(item => {
      if (stockMap.hasOwnProperty(item.itemId)) {
        stockMap[item.itemId] += item.quantity
      }
    })
  })

  // Subtract stock returns
  stockReturns.forEach(return_ => {
    return_.items.forEach(item => {
      if (stockMap.hasOwnProperty(item.itemId)) {
        stockMap[item.itemId] -= item.quantity
      }
    })
  })

  // Subtract sales
  sales.forEach(sale => {
    sale.items.forEach(item => {
      if (stockMap.hasOwnProperty(item.itemId)) {
        stockMap[item.itemId] -= item.quantity
      }
    })
  })

  // Add sale returns
  saleReturns.forEach(return_ => {
    return_.items.forEach(item => {
      if (stockMap.hasOwnProperty(item.itemId)) {
        stockMap[item.itemId] += item.quantity
      }
    })
  })

  return stockMap
}

// Clear stock cache (call this after any stock-affecting operation)
export const clearStockCache = () => {
  stockCache = {
    data: null,
    timestamp: 0
  }
}

// Default permissions structure
export const defaultPermissions = {
  items: false,
  stockPurchase: false,
  stockReturn: false,
  sale: false,
  saleReturn: false,
  closingStock: false,
  users: false,
}

// ==================== CATEGORIES ====================
export const getCategories = async () => {
  if (!isSupabaseConfigured()) {
    console.error('Supabase not configured. Please configure Supabase to use the application.')
    return []
  }

  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true })

    if (error) {
      console.error('Error fetching categories:', error)
      return []
    }

    return (data || []).map(cat => ({
      id: cat.id,
      name: cat.name,
      description: cat.description || '',
      createdAt: cat.created_at,
      updatedAt: cat.updated_at,
    }))
  } catch (error) {
    console.error('Error in getCategories:', error)
    return []
  }
}

export const saveCategory = async (category) => {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase not configured. Please configure Supabase to use the application.')
  }

  const payload = {
    name: category.name.trim(),
    description: (category.description || '').trim(),
    updated_at: new Date().toISOString(),
  }

  if (!payload.name) {
    throw new Error('Category name is required')
  }

  try {
    if (category.id && !String(category.id).startsWith('temp-')) {
      const { data, error } = await supabase
        .from('categories')
        .update(payload)
        .eq('id', category.id)
        .select()
        .single()

      if (error) throw error
      return {
        id: data.id,
        name: data.name,
        description: data.description || '',
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      }
    }

    const { data, error } = await supabase
      .from('categories')
      .insert(payload)
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      name: data.name,
      description: data.description || '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    }
  } catch (error) {
    console.error('Error in saveCategory:', error)
    throw error
  }
}

export const deleteCategory = async (id) => {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase not configured. Please configure Supabase to use the application.')
  }

  try {
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)

    if (error) throw error
    return true
  } catch (error) {
    console.error('Error in deleteCategory:', error)
    throw error
  }
}

// ==================== APP SETTINGS (brand etc.) ====================
const SETTINGS_STORAGE_KEY = 'pos_app_settings'
const SETTINGS_UPDATED_EVENT = 'pos-settings-updated'

export const defaultSettings = {
  brandName: 'POS System',
  tagline: '',
  address: '',
  phone: '',
  email: '',
}

const normalizeSettings = (raw = {}) => ({
  brandName: (raw.brandName || raw.brand_name || defaultSettings.brandName).trim() || defaultSettings.brandName,
  tagline: (raw.tagline || '').trim(),
  address: (raw.address || '').trim(),
  phone: (raw.phone || '').trim(),
  email: (raw.email || '').trim(),
})

const cacheSettingsLocally = (settings) => {
  const normalized = normalizeSettings(settings)
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalized))
  window.dispatchEvent(new CustomEvent(SETTINGS_UPDATED_EVENT, { detail: normalized }))
  return normalized
}

export const getSettingsSync = () => {
  try {
    const cached = localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (cached) return normalizeSettings(JSON.parse(cached))
  } catch (error) {
    console.error('Error reading cached settings:', error)
  }
  return { ...defaultSettings }
}

export const getSettings = async () => {
  const cached = getSettingsSync()

  if (!isSupabaseConfigured()) {
    return cached
  }

  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle()

    if (error) {
      console.error('Error fetching settings:', error)
      return cached
    }

    if (!data) {
      return cached
    }

    return cacheSettingsLocally({
      brandName: data.brand_name,
      tagline: data.tagline,
      address: data.address,
      phone: data.phone,
      email: data.email,
    })
  } catch (error) {
    console.error('Error in getSettings:', error)
    return cached
  }
}

export const saveSettings = async (settings) => {
  const normalized = normalizeSettings(settings)
  cacheSettingsLocally(normalized)

  if (!isSupabaseConfigured()) {
    return normalized
  }

  try {
    const { error } = await supabase
      .from('app_settings')
      .upsert({
        id: 'default',
        brand_name: normalized.brandName,
        tagline: normalized.tagline,
        address: normalized.address,
        phone: normalized.phone,
        email: normalized.email,
        updated_at: new Date().toISOString(),
      })

    if (error) {
      console.error('Error saving settings:', error)
      throw error
    }

    return normalized
  } catch (error) {
    console.error('Error in saveSettings:', error)
    throw error
  }
}

export const subscribeSettings = (callback) => {
  const handler = (event) => callback(event.detail || getSettingsSync())
  window.addEventListener(SETTINGS_UPDATED_EVENT, handler)
  window.addEventListener('storage', handler)
  return () => {
    window.removeEventListener(SETTINGS_UPDATED_EVENT, handler)
    window.removeEventListener('storage', handler)
  }
}
