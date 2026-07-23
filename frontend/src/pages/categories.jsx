import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import client from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Categories() {
  const { isAdmin } = useAuth()
  const [categories, setCategories] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ category_name: '', description: '' })

  const load = () => client.get('/api/categories/').then((r) => setCategories(r.data))
  useEffect(() => { load() }, [])

  const openAdd = () => { setEditing(null); setForm({ category_name: '', description: '' }); setShowModal(true) }
  const openEdit = (c) => { setEditing(c); setForm({ category_name: c.category_name, description: c.description || '' }); setShowModal(true) }

  const save = async (e) => {
    e.preventDefault()
    if (editing) await client.put(`/api/categories/${editing.id}`, form)
    else await client.post('/api/categories/', form)
    setShowModal(false)
    load()
  }

  const remove = async (c) => {
    if (!confirm(`Delete category "${c.category_name}"?`)) return
    await client.delete(`/api/categories/${c.id}`)
    load()
  }

  return (
    <div>
      <div className="toolbar">
        <div />
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Category</button>
      </div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Description</th><th></th></tr></thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id}>
                  <td>{c.category_name}</td>
                  <td>{c.description}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => openEdit(c)}><Pencil size={13} /></button>{' '}
                    {isAdmin && <button className="btn btn-danger btn-sm" onClick={() => remove(c)}><Trash2 size={13} /></button>}
                  </td>
                </tr>
              ))}
              {categories.length === 0 && <tr><td colSpan={3} className="empty-state">No categories yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editing ? 'Edit Category' : 'Add Category'}</h2>
            <form onSubmit={save}>
              <div className="form-field">
                <label>Category Name *</label>
                <input required value={form.category_name} onChange={(e) => setForm({ ...form, category_name: e.target.value })} />
              </div>
              <div className="form-field">
                <label>Description</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
