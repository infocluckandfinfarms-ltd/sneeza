import { useEffect, useState } from 'react'
import { Plus, Trash2, XCircle } from 'lucide-react'
import client from '../api/client'
import { useAuth } from '../context/AuthContext'

function money(v) { return 'GH₵ ' + Number(v || 0).toFixed(2) }

export default function Purchases() {
  const { isAdmin } = useAuth()
  const [purchases, setPurchases] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [products, setProducts] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [supplierId, setSupplierId] = useState('')
  const [items, setItems] = useState([])
  const [error, setError] = useState('')

  const load = () => client.get('/api/purchases/').then((r) => setPurchases(r.data))
  useEffect(() => { load() }, [])
  useEffect(() => {
    client.get('/api/suppliers/').then((r) => setSuppliers(r.data))
    client.get('/api/products/').then((r) => setProducts(r.data))
  }, [])

  const openAdd = () => { setSupplierId(''); setItems([]); setError(''); setShowModal(true) }

  const addItemRow = () => setItems([...items, { product_id: '', quantity: 1, cost_price: '' }])
  const updateItem = (idx, key, value) => {
    const next = [...items]
    next[idx][key] = value
    if (key === 'product_id') {
      const p = products.find((pr) => pr.id === Number(value))
      if (p) next[idx].cost_price = p.cost_price
    }
    setItems(next)
  }
  const removeItemRow = (idx) => setItems(items.filter((_, i) => i !== idx))

  const total = items.reduce((sum, it) => sum + Number(it.quantity || 0) * Number(it.cost_price || 0), 0)

  const save = async (e) => {
    e.preventDefault()
    setError('')
    if (!supplierId || items.length === 0) { setError('Select a supplier and add at least one item'); return }
    try {
      await client.post('/api/purchases/', {
        supplier_id: Number(supplierId),
        items: items.map((it) => ({ product_id: Number(it.product_id), quantity: Number(it.quantity), cost_price: Number(it.cost_price) })),
      })
      setShowModal(false)
      load()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save purchase')
    }
  }

  const cancelPurchase = async (p) => {
    if (!confirm(`Cancel purchase PO-${p.id}? Stock will be reversed.`)) return
    try {
      await client.post(`/api/purchases/${p.id}/cancel`)
      load()
    } catch (err) {
      alert(err.response?.data?.detail || 'Could not cancel purchase')
    }
  }

  return (
    <div>
      <div className="toolbar">
        <div />
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> New Purchase</button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>PO #</th><th>Supplier</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {purchases.map((p) => (
                <tr key={p.id}>
                  <td>PO-{p.id}</td>
                  <td>{p.supplier_name}</td>
                  <td>{new Date(p.purchase_date).toLocaleString()}</td>
                  <td>{p.items.length}</td>
                  <td>{money(p.total_amount)}</td>
                  <td><span className={`badge ${p.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>{p.status}</span></td>
                  <td>
                    {isAdmin && p.status === 'completed' && (
                      <button className="btn btn-danger btn-sm" onClick={() => cancelPurchase(p)}><XCircle size={13} /> Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
              {purchases.length === 0 && <tr><td colSpan={7} className="empty-state">No purchases recorded yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ width: 640 }} onClick={(e) => e.stopPropagation()}>
            <h2>New Purchase Invoice</h2>
            {error && <div className="login-error">{error}</div>}
            <form onSubmit={save}>
              <div className="form-field">
                <label>Supplier *</label>
                <select required value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                  <option value="">-- Select Supplier --</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.supplier_name}</option>)}
                </select>
              </div>

              {items.map((it, idx) => (
                <div key={idx} className="form-grid" style={{ gridTemplateColumns: '2fr 1fr 1fr auto', alignItems: 'end' }}>
                  <div className="form-field">
                    <label>Product</label>
                    <select required value={it.product_id} onChange={(e) => updateItem(idx, 'product_id', e.target.value)}>
                      <option value="">-- Select --</option>
                      {products.map((p) => <option key={p.id} value={p.id}>{p.product_name}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Qty</label>
                    <input required type="number" min="1" value={it.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} />
                  </div>
                  <div className="form-field">
                    <label>Cost Price</label>
                    <input required type="number" step="0.01" value={it.cost_price} onChange={(e) => updateItem(idx, 'cost_price', e.target.value)} />
                  </div>
                  <button type="button" className="btn btn-danger btn-sm" style={{ marginBottom: 12 }} onClick={() => removeItemRow(idx)}><Trash2 size={13} /></button>
                </div>
              ))}

              <button type="button" className="btn btn-secondary btn-sm" onClick={addItemRow}><Plus size={13} /> Add Item</button>

              <div className="pos-total-row grand" style={{ marginTop: 14 }}>
                <span>Total</span><span>{money(total)}</span>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Purchase</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
