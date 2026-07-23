import { useEffect, useState } from 'react'
import { Plus, Search, Pencil, Trash2, History } from 'lucide-react'
import client from '../api/client'
import { useAuth } from '../context/AuthContext'

const emptyForm = {
  product_name: '', barcode: '', category_id: '', image_url: '',
  quantity: 0, reorder_level: 10, cost_price: '', selling_price: '', is_active: true,
}

export default function Products() {
  const { isAdmin } = useAuth()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [historyFor, setHistoryFor] = useState(null)
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')

  const load = () => {
    client.get('/api/products/', { params: search ? { search } : {} }).then((r) => setProducts(r.data))
  }

  useEffect(() => { load() }, [search])
  useEffect(() => { client.get('/api/categories/').then((r) => setCategories(r.data)) }, [])

  const openAdd = () => { setEditing(null); setForm(emptyForm); setError(''); setShowModal(true) }
  const openEdit = (p) => {
    setEditing(p)
    setForm({
      product_name: p.product_name, barcode: p.barcode || '', category_id: p.category_id || '',
      image_url: p.image_url || '', quantity: p.quantity, reorder_level: p.reorder_level,
      cost_price: p.cost_price, selling_price: p.selling_price, is_active: p.is_active,
    })
    setError('')
    setShowModal(true)
  }

  const save = async (e) => {
    e.preventDefault()
    setError('')
    const payload = {
      ...form,
      category_id: form.category_id ? Number(form.category_id) : null,
      cost_price: Number(form.cost_price),
      selling_price: Number(form.selling_price),
      reorder_level: Number(form.reorder_level),
      quantity: Number(form.quantity),
    }
    try {
      if (editing) {
        await client.put(`/api/products/${editing.id}`, payload)
      } else {
        await client.post('/api/products/', payload)
      }
      setShowModal(false)
      load()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save product')
    }
  }

  const remove = async (p) => {
    if (!confirm(`Deactivate "${p.product_name}"? It will be hidden from POS but history is kept.`)) return
    await client.delete(`/api/products/${p.id}`)
    load()
  }

  const openHistory = async (p) => {
    setHistoryFor(p)
    const r = await client.get(`/api/products/${p.id}/stock-history`)
    setHistory(r.data)
  }

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-search">
          <input placeholder="Search by name or barcode..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Product</button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product</th><th>Barcode</th><th>Category</th><th>Stock</th>
                <th>Cost Price</th><th>Selling Price</th><th>Status</th><th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.product_name}</td>
                  <td>{p.barcode || '-'}</td>
                  <td>{p.category_name || '-'}</td>
                  <td>
                    {p.quantity}
                    {p.quantity <= 0 && <span className="badge badge-danger" style={{ marginLeft: 6 }}>out</span>}
                    {p.quantity > 0 && p.quantity <= p.reorder_level && <span className="badge badge-warning" style={{ marginLeft: 6 }}>low</span>}
                  </td>
                  <td>GH₵ {Number(p.cost_price).toFixed(2)}</td>
                  <td>GH₵ {Number(p.selling_price).toFixed(2)}</td>
                  <td><span className={`badge ${p.is_active ? 'badge-success' : 'badge-muted'}`}>{p.is_active ? 'active' : 'inactive'}</span></td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => openHistory(p)} title="Stock history"><History size={13} /></button>{' '}
                    <button className="btn btn-secondary btn-sm" onClick={() => openEdit(p)} title="Edit"><Pencil size={13} /></button>{' '}
                    {isAdmin && <button className="btn btn-danger btn-sm" onClick={() => remove(p)} title="Deactivate"><Trash2 size={13} /></button>}
                  </td>
                </tr>
              ))}
              {products.length === 0 && <tr><td colSpan={8} className="empty-state">No products found</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editing ? 'Edit Product' : 'Add Product'}</h2>
            {error && <div className="login-error">{error}</div>}
            <form onSubmit={save}>
              <div className="form-field">
                <label>Product Name *</label>
                <input required value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} />
              </div>
              <div className="form-grid">
                <div className="form-field">
                  <label>Barcode</label>
                  <input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Category</label>
                  <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                    <option value="">-- None --</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.category_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-grid">
                <div className="form-field">
                  <label>Cost Price (GH₵) *</label>
                  <input required type="number" step="0.01" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Selling Price (GH₵) *</label>
                  <input required type="number" step="0.01" value={form.selling_price} onChange={(e) => setForm({ ...form, selling_price: e.target.value })} />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-field">
                  <label>{editing ? 'Current Stock (read-only — use Purchases to add stock)' : 'Initial Stock'}</label>
                  <input type="number" disabled={!!editing} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Reorder Level</label>
                  <input type="number" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} />
                </div>
              </div>
              <div className="form-field">
                <label>Product Image URL</label>
                <input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://..." />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Product</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {historyFor && (
        <div className="modal-backdrop" onClick={() => setHistoryFor(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Stock History — {historyFor.product_name}</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Type</th><th>Qty</th><th>Reference</th></tr></thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td>{new Date(h.movement_date).toLocaleString()}</td>
                      <td><span className={`badge ${h.movement_type === 'IN' ? 'badge-success' : 'badge-danger'}`}>{h.movement_type}</span></td>
                      <td>{h.quantity}</td>
                      <td>{h.reference}</td>
                    </tr>
                  ))}
                  {history.length === 0 && <tr><td colSpan={4} className="empty-state">No movements recorded</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setHistoryFor(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
