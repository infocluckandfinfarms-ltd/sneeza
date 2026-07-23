import { useEffect, useState } from 'react'
import { DatabaseBackup, Download, Upload } from 'lucide-react'
import client from '../api/client'

export default function Backup() {
  const [backups, setBackups] = useState([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const load = () => client.get('/api/backup/list').then((r) => setBackups(r.data))
  useEffect(() => { load() }, [])

  const createBackup = async () => {
    setBusy(true)
    setMessage('')
    try {
      const { data } = await client.post('/api/backup/create')
      setMessage(`Backup created: ${data.filename}`)
      load()
    } catch (err) {
      setMessage(err.response?.data?.detail || 'Backup failed')
    } finally {
      setBusy(false)
    }
  }

  const restoreBackup = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!confirm('Restoring will apply this dump on top of the current database. Continue?')) return
    const formData = new FormData()
    formData.append('file', file)
    setBusy(true)
    setMessage('')
    try {
      await client.post('/api/backup/restore', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      setMessage('Database restored successfully. Please refresh the app.')
    } catch (err) {
      setMessage(err.response?.data?.detail || 'Restore failed')
    } finally {
      setBusy(false)
    }
  }

  const download = (filename) => {
    const token = localStorage.getItem('pos_token')
    const url = `${client.defaults.baseURL}/api/backup/download/${filename}`
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.blob())
      .then((blob) => {
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = filename
        link.click()
      })
  }

  return (
    <div>
      <p className="page-subtitle">
        Backups require the PostgreSQL client tools (<code>pg_dump</code> / <code>psql</code>) to be installed
        and available on the server's PATH. See the README for setup instructions.
      </p>

      {message && <div className="login-error" style={{ background: '#e6f4ea', color: '#14532d' }}>{message}</div>}

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Create Backup</h3>
        <button className="btn btn-primary" onClick={createBackup} disabled={busy}>
          <DatabaseBackup size={15} /> {busy ? 'Working...' : 'Backup Now'}
        </button>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Restore From Backup</h3>
        <label className="btn btn-secondary" style={{ display: 'inline-flex' }}>
          <Upload size={15} /> Choose .sql file to restore
          <input type="file" accept=".sql" onChange={restoreBackup} style={{ display: 'none' }} disabled={busy} />
        </label>
      </div>

      <div className="card">
        <h3>Available Backups</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>File</th><th>Size</th><th></th></tr></thead>
            <tbody>
              {backups.map((b) => (
                <tr key={b.filename}>
                  <td>{b.filename}</td>
                  <td>{(b.size_bytes / 1024).toFixed(1)} KB</td>
                  <td><button className="btn btn-secondary btn-sm" onClick={() => download(b.filename)}><Download size={13} /> Download</button></td>
                </tr>
              ))}
              {backups.length === 0 && <tr><td colSpan={3} className="empty-state">No backups yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
