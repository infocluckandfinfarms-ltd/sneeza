import { useEffect, useState } from 'react'
import { XCircle, Eye } from 'lucide-react'
import client from '../api/client'
import { useAuth } from '../context/AuthContext'

function money(v) { return 'GH₵ ' + Number(v || 0).toFixed(2) }

export default function Sales() {
  const { isAdmin } = useAuth()
  const [sales, setSales] = useState([])
  const [viewing, setViewing] = useState(null)

  const load = () => client.get('/api/sales/').then((r) => setSales(r.data))
  useEffect(() => { load() }, [])

  const cancelSale = async (s) => {
    if (!confirm(`Cancel sale SL-${s.id}? Stock will be restored.`)) return
    try {
      await client.post(`/api/sales/${s.id}/cancel`)
      load()
    } catch (err) {
      alert(err.response?.data?.detail || 'Could not cancel sale')
    }
  }

  return (
    <div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Invoice #</th><th>Customer</th><th>Date</th><th>Payment</th><th>Total</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s.id}>
                  <td>SL-{s.id}</td>
                  <td>{s.customer_name || 'Walk-in'}</td>
                  <td>{new Date(s.sale_date).toLocaleString()}</td>
                  <td style={{ textTransform: 'capitalize' }}>{s.payment_method}</td>
                  <td>{money(s.total_amount)}</td>
                  <td><span className={`badge ${s.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>{s.status}</span></td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => setViewing(s)}><Eye size={13} /></button>{' '}
                    {isAdmin && s.status === 'completed' && (
                      <button className="btn btn-danger btn-sm" onClick={() => cancelSale(s)}><XCircle size={13} /> Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
              {sales.length === 0 && <tr><td colSpan={7} className="empty-state">No sales recorded yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {viewing && (
        <div className="modal-backdrop" onClick={() => setViewing(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Invoice SL-{viewing.id}</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead>
                <tbody>
                  {viewing.items.map((it) => (
                    <tr key={it.id}>
                      <td>{it.product_name}</td>
                      <td>{it.quantity}</td>
                      <td>{money(it.price)}</td>
                      <td>{money(it.quantity * it.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pos-total-row grand" style={{ marginTop: 10 }}>
              <span>Total</span><span>{money(viewing.total_amount)}</span>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setViewing(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
