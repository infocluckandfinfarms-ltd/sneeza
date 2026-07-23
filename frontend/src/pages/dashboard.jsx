import { useEffect, useState } from 'react'
import client from '../api/client'

function money(v) {
  return 'GH₵ ' + Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    client.get('/api/dashboard/summary').then((res) => setData(res.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="empty-state">Loading dashboard...</div>
  if (!data) return <div className="empty-state">Could not load dashboard data.</div>

  const stats = [
    { label: 'Total Products', value: data.total_products },
    { label: 'Total Categories', value: data.total_categories },
    { label: 'Total Suppliers', value: data.total_suppliers },
    { label: 'Total Customers', value: data.total_customers },
    { label: 'Current Stock Value', value: money(data.current_stock_value) },
    { label: "Today's Sales", value: `${money(data.todays_sales_total)} (${data.todays_sales_count})` },
    { label: "Today's Purchases", value: `${money(data.todays_purchases_total)} (${data.todays_purchases_count})` },
    { label: 'Low Stock Alert', value: data.low_stock_alert_count, cls: data.low_stock_alert_count > 0 ? 'warn' : 'good' },
    { label: 'Out of Stock Alert', value: data.out_of_stock_alert_count, cls: data.out_of_stock_alert_count > 0 ? 'alert' : 'good' },
    { label: 'Monthly Revenue', value: money(data.monthly_revenue) },
    { label: 'Monthly Profit', value: money(data.monthly_profit), cls: 'good' },
  ]

  return (
    <div>
      <div className="stat-grid">
        {stats.map((s) => (
          <div key={s.label} className={`stat-card ${s.cls || ''}`}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="two-col">
        <div className="card">
          <h3>Recent Sales</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>Customer</th><th>Date</th><th>Payment</th><th>Total</th><th>Status</th></tr>
              </thead>
              <tbody>
                {data.recent_sales.map((s) => (
                  <tr key={s.id}>
                    <td>SL-{s.id}</td>
                    <td>{s.customer_name}</td>
                    <td>{new Date(s.sale_date).toLocaleString()}</td>
                    <td style={{ textTransform: 'capitalize' }}>{s.payment_method}</td>
                    <td>{money(s.total_amount)}</td>
                    <td><span className={`badge ${s.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>{s.status}</span></td>
                  </tr>
                ))}
                {data.recent_sales.length === 0 && <tr><td colSpan={6} className="empty-state">No sales yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3>Recent Purchases</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>Supplier</th><th>Date</th><th>Total</th><th>Status</th></tr>
              </thead>
              <tbody>
                {data.recent_purchases.map((p) => (
                  <tr key={p.id}>
                    <td>PO-{p.id}</td>
                    <td>{p.supplier_name}</td>
                    <td>{new Date(p.purchase_date).toLocaleString()}</td>
                    <td>{money(p.total_amount)}</td>
                    <td><span className={`badge ${p.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>{p.status}</span></td>
                  </tr>
                ))}
                {data.recent_purchases.length === 0 && <tr><td colSpan={5} className="empty-state">No purchases yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
