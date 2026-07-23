import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, History } from 'lucide-react'
import client from '../api/client'
import { useAuth } from '../context/AuthContext'

const empty = { supplier_name: '', contact_person: '', phone: '', email: '', address: '' }

export default function Suppliers() {
  const { isAdmin } = useAuth()
  const [suppliers, setSuppliers] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)
  const [historyFor, setHistoryFor] = useState(null)
  const [history, setHistory] = useState([])

  const load = () => client.get('/api/suppliers/').then((r) => setSuppliers(r.data))
  useEffect(() => { load() }, [])

  const openAdd = () => { setEditing(null); setForm(empty); setShowModal(true) }
  const openEdit = (s) => { setEditing(s); setForm({ supplier_name: s.supplier_name, contact_person: s.contact_person || '', phone: s.phone || '', email: s.email || '', address: s.address || '' }); setShowModal(true) }

  const save = async (e) => {
    e.preventDefault()
    if (editing) await client.put(`/api/suppliers/${editing.id}`, form)
    else await client.post('/api/suppliers/', form)
    setShowModal(false)
    load()
  }

  const remove = async (s) => {
    if (!confirm(`Delete supplier "${s.supplier_name}"?`)) return
    await client.delete(`/api/suppliers/${s.id}`)
    load()
  }

  const openHistory = async (s) => {
    setHistoryFor(s)
    const r = await client.get(`/api/suppliers/${s.id}/history`)
    setHistory(r.data)
  }

  return (
    <div>
      <div className="toolbar">
        <div />
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Supplier</button>
      </div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Contact Person</th><th>Phone</th><th>Email</th><th></th></tr></thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <td>{s.supplier_name}</td>
                  <td>{s.contact_person}</td>
                  <td>{s.phone}</td>
                  <td>{s.email}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => openHistory(s)}><History size={13} /></button>{' '}
                    <button className="btn btn-secondary btn-sm" onClick={() => openEdit(s)}><Pencil size={13} /></button>{' '}
                    {isAdmin && <button className="btn btn-danger btn-sm" onClick={() => remove(s)}><Trash2 size={13} /></button>}
                  </td>
                </tr>
              ))}
              {suppliers.length === 0 && <tr><td colSpan={5} className="empty-state">No suppliers yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editing ? 'Edit Supplier' : 'Add Supplier'}</h2>
            <form onSubmit={save}>
              <div className="form-field"><label>Supplier Name *</label><input required value={form.supplier_name} onChange={(e) => setForm({ ...form, supplier_name: e.target.value })} /></div>
              <div className="form-field"><label>Contact Person</label><input value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} /></div>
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
            <h2>Purchase History — {historyFor.supplier_name}</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>PO #</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.purchase_id}>
                      <td>PO-{h.purchase_id}</td>
                      <td>{new Date(h.purchase_date).toLocaleString()}</td>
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
