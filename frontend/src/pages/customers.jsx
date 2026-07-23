import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, History } from 'lucide-react'
import client from '../api/client'
import { useAuth } from '../context/AuthContext'

const empty = { customer_name: '', phone: '', email: '', address: '' }

export default function Customers() {
  const { isAdmin } = useAuth()
  const [customers, setCustomers] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)
  const [historyFor, setHistoryFor] = useState(null)
  const [history, setHistory] = useState([])

  const load = () => client.get('/api/customers/').then((r) => setCustomers(r.data))
  useEffect(() => { load() }, [])

  const openAdd = () => { setEditing(null); setForm(empty); setShowModal(true) }
  const openEdit = (c) => { setEditing(c); setForm({ customer_name: c.customer_name, phone: c.phone || '', email: c.email || '', address: c.address || '' }); setShowModal(true) }

  const save = async (e) => {
    e.preventDefault()
    if (editing) await client.put(`/api/customers/${editing.id}`, form)
    else await client.post('/api/customers/', form)
    setShowModal(false)
    load()
  }

  const remove = async (c) => {
    if (!confirm(`Delete customer "${c.customer_name}"?`)) return
    await client.delete(`/api/customers/${c.id}`)
    load()
  }

  const openHistory = async (c) => {
    setHistoryFor(c)
    const r = await client.get(`/api/customers/${c.id}/history`)
    setHistory(r.data)
  }

  return (
    <div>
      <div className="toolbar">
        <div />
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Customer</button>
      </div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Address</th><th></th></tr></thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td>{c.customer_name}</td>
                  <td>{c.phone}</td>
                  <td>{c.email}</td>
                  <td>{c.address}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => openHistory(c)}><History size={13} /></button>{' '}
                    <button className="btn btn-secondary btn-sm" onClick={() => openEdit(c)}><Pencil size={13} /></button>{' '}
                    {isAdmin && <button className="btn btn-danger btn-sm" onClick={() => remove(c)}><Trash2 size={13} /></button>}
                  </td>
                </tr>
              ))}
              {customers.length === 0 && <tr><td colSpan={5} className="empty-state">No customers yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editing ? 'Edit Customer' : 'Add Customer'}</h2>
            <form onSubmit={save}>
              <div className="form-field"><label>Customer Name *</label><input required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} /></div>
              <div className="form-grid">
                <div className="form-field"><label>Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="form-field"><label>Email</label><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              </div>
              <div className="form-field"><label>Address</label><textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {historyFor && (
        <div className="modal-backdrop" onClick={() => setHistoryFor(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Purchase History — {historyFor.customer_name}</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Sale #</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.sale_id}>
                      <td>SL-{h.sale_id}</td>
                      <td>{new Date(h.sale_date).toLocaleString()}</td>
                      <td>GH₵ {Number(h.total_amount).toFixed(2)}</td>
                      <td><span className={`badge ${h.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>{h.status}</span></td>
                    </tr>
                  ))}
                  {history.length === 0 && <tr><td colSpan={4} className="empty-state">No purchases yet</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="modal-actions"><button className="btn btn-secondary" onClick={() => setHistoryFor(null)}>Close</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
