import { useEffect, useState } from 'react'
import client from '../api/client'

const REPORTS = [
  { key: 'current-stock', label: 'Current Stock' },
  { key: 'stock-valuation', label: 'Stock Valuation' },
  { key: 'low-stock', label: 'Low Stock' },
  { key: 'out-of-stock', label: 'Out of Stock' },
  { key: 'sales-summary', label: 'Sales Summary' },
  { key: 'daily-sales', label: 'Daily Sales' },
  { key: 'monthly-sales', label: 'Monthly Sales' },
  { key: 'purchase-summary', label: 'Purchase Summary' },
  { key: 'profit', label: 'Profit Report' },
  { key: 'best-selling', label: 'Best Selling Products' },
]

function formatVal(v) {
  if (v === null || v === undefined) return '-'
  if (typeof v === 'number') return v
  if (!isNaN(v) && v !== '' && String(v).match(/^-?\d+(\.\d+)?$/)) return Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })
  if (typeof v === 'string' && v.match(/^\d{4}-\d{2}-\d{2}T/)) return new Date(v).toLocaleString()
  return v
}

export default function Reports() {
  const [active, setActive] = useState('current-stock')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    client.get(`/api/reports/${active}`).then((r) => setRows(r.data)).finally(() => setLoading(false))
  }, [active])

  const columns = rows.length > 0 ? Object.keys(rows[0]) : []

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {REPORTS.map((r) => (
          <button
            key={r.key}
            className={`btn btn-sm ${active === r.key ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActive(r.key)}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="card">
        {loading ? (
          <div className="empty-state">Loading report...</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {columns.map((c) => <th key={c}>{c.replace(/_/g, ' ')}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    {columns.map((c) => <td key={c}>{formatVal(row[c])}</td>)}
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={Math.max(columns.length, 1)} className="empty-state">No data for this report yet</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
