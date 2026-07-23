import { useEffect, useState } from 'react'
import { Plus, Power } from 'lucide-react'
import client from '../api/client'

const empty = { username: '', password: '', full_name: '', role: 'employee' }

export default function UsersAdmin() {
  const [users, setUsers] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')

  const load = () => client.get('/api/users/').then((r) => setUsers(r.data))
  useEffect(() => { load() }, [])

  const save = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await client.post('/api/users/', form)
      setShowModal(false)
      setForm(empty)
      load()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create user')
    }
  }

  const toggle = async (u) => {
    await client.patch(`/api/users/${u.id}/toggle-active`)
    load()
  }

  return (
    <div>
      <p className="page-subtitle">Administrators have full access, including deletions, cancellations, and user management. Employees can operate the POS and manage inventory records.</p>
      <div className="toolbar">
        <div />
        <button className="btn btn-primary" onClick={() => { setForm(empty); setError(''); setShowModal(true) }}><Plus size={15} /> Add User</button>
      </div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Username</th><th>Full Name</th><th>Role</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.username}</td>
                  <td>{u.full_name}</td>
                  <td><span className="role-badge">{u.role}</span></td>
                  <td><span className={`badge ${u.is_active ? 'badge-success' : 'badge-muted'}`}>{u.is_active ? 'active' : 'disabled'}</span></td>
                  <td><button className="btn btn-secondary btn-sm" onClick={() => toggle(u)}><Power size={13} /> {u.is_active ? 'Disable' : 'Enable'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Add User</h2>
            {error && <div className="login-error">{error}</div>}
            <form onSubmit={save}>
              <div className="form-field"><label>Username *</label><input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
              <div className="form-field"><label>Full Name *</label><input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
              <div className="form-field"><label>Password *</label><input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
              <div className="form-field">
                <label>Role</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="employee">Employee</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create User</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
