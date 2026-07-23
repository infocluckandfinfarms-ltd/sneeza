import { useEffect, useRef, useState } from 'react'
import { Trash2, ScanBarcode, Printer } from 'lucide-react'
import client from '../api/client'

function money(v) {
  return 'GH₵ ' + Number(v || 0).toFixed(2)
}

export default function POS() {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [barcode, setBarcode] = useState('')
  const [cart, setCart] = useState([]) // { product, quantity }
  const [customers, setCustomers] = useState([])
  const [customerId, setCustomerId] = useState('')
  const [discount, setDiscount] = useState(0)
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState(null)
  const barcodeRef = useRef(null)

  const loadProducts = () => client.get('/api/products/', { params: search ? { search } : {} }).then((r) => setProducts(r.data))

  useEffect(() => { loadProducts() }, [search])
  useEffect(() => { client.get('/api/customers/').then((r) => setCustomers(r.data)) }, [])
  useEffect(() => { barcodeRef.current?.focus() }, [])

  const addToCart = (product) => {
    setError('')
    setCart((prev) => {
      const existing = prev.find((l) => l.product.id === product.id)
      const currentQty = existing ? existing.quantity : 0
      if (currentQty + 1 > product.quantity) {
        setError(`Only ${product.quantity} unit(s) of "${product.product_name}" in stock`)
        return prev
      }
      if (existing) {
        return prev.map((l) => (l.product.id === product.id ? { ...l, quantity: l.quantity + 1 } : l))
      }
      return [...prev, { product, quantity: 1 }]
    })
  }

  const handleBarcodeSubmit = async (e) => {
    e.preventDefault()
    if (!barcode.trim()) return
    try {
      const { data } = await client.get(`/api/products/barcode/${encodeURIComponent(barcode.trim())}`)
      addToCart(data)
      setBarcode('')
    } catch {
      setError(`No product found for barcode "${barcode}"`)
    }
  }

  const changeQty = (productId, delta) => {
    setError('')
    setCart((prev) => prev.map((l) => {
      if (l.product.id !== productId) return l
      const newQty = l.quantity + delta
      if (newQty > l.product.quantity) {
        setError(`Only ${l.product.quantity} unit(s) in stock`)
        return l
      }
      return { ...l, quantity: Math.max(1, newQty) }
    }))
  }

  const removeLine = (productId) => setCart((prev) => prev.filter((l) => l.product.id !== productId))

  const subtotal = cart.reduce((sum, l) => sum + l.quantity * Number(l.product.selling_price), 0)
  const total = Math.max(0, subtotal - Number(discount || 0))

  const checkout = async () => {
    if (cart.length === 0) return
    setError('')
    try {
      const payload = {
        customer_id: customerId ? Number(customerId) : null,
        discount: Number(discount || 0),
        payment_method: paymentMethod,
        items: cart.map((l) => ({ product_id: l.product.id, quantity: l.quantity, price: l.product.selling_price })),
      }
      const { data } = await client.post('/api/sales/', payload)
      setReceipt(data)
      setCart([])
      setDiscount(0)
      setCustomerId('')
      loadProducts()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not complete sale')
    }
  }

  return (
    <div>
      {error && <div className="login-error" style={{ marginBottom: 12 }}>{error}</div>}

      <div className="toolbar">
        <form onSubmit={handleBarcodeSubmit} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <ScanBarcode size={18} color="#6b7280" />
          <input
            ref={barcodeRef}
            placeholder="Scan or type barcode, press Enter"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            style={{ padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 6, width: 260 }}
          />
        </form>
        <div className="toolbar-search">
          <input placeholder="Search products by name..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="pos-layout">
        <div className="pos-products">
          <div className="pos-grid">
            {products.map((p) => (
              <button
                key={p.id}
                className="pos-product-card"
                onClick={() => addToCart(p)}
                disabled={p.quantity <= 0}
              >
                <div className="pname">{p.product_name}</div>
                <div className="pprice">{money(p.selling_price)}</div>
                <div className="pstock">{p.quantity > 0 ? `${p.quantity} in stock` : 'Out of stock'}</div>
              </button>
            ))}
            {products.length === 0 && <div className="empty-state">No products match your search</div>}
          </div>
        </div>

        <div className="pos-cart">
          <div className="pos-cart-header">Current Sale ({cart.length} items)</div>
          <div className="pos-cart-items">
            {cart.map((l) => (
              <div className="cart-line" key={l.product.id}>
                <div>
                  <div className="cname">{l.product.product_name}</div>
                  <div className="csub">{money(l.product.selling_price)} each</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button className="qty-btn" onClick={() => changeQty(l.product.id, -1)}>-</button>
                  <span style={{ minWidth: 18, textAlign: 'center' }}>{l.quantity}</span>
                  <button className="qty-btn" onClick={() => changeQty(l.product.id, 1)}>+</button>
                  <button className="qty-btn" onClick={() => removeLine(l.product.id)}><Trash2 size={12} /></button>
                </div>
              </div>
            ))}
            {cart.length === 0 && <div className="empty-state">Cart is empty</div>}
          </div>
          <div className="pos-cart-footer">
            <div className="form-field">
              <label>Customer</label>
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">Walk-in Customer</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.customer_name}</option>)}
              </select>
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label>Discount (GH₵)</label>
                <input type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Payment Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
            </div>
            <div className="pos-total-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
            <div className="pos-total-row"><span>Discount</span><span>-{money(discount)}</span></div>
            <div className="pos-total-row grand"><span>Total</span><span>{money(total)}</span></div>
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 10 }} onClick={checkout} disabled={cart.length === 0}>
              Complete Sale
            </button>
          </div>
        </div>
      </div>

      {receipt && <ReceiptModal sale={receipt} onClose={() => setReceipt(null)} />}
    </div>
  )
}

function ReceiptModal({ sale, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Sale Complete — Invoice SL-{sale.id}</h2>
        <div className="receipt" id="printable-receipt">
          <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '18px' }}>
  CLUCK & FIN SUPERMARKET
</div>
<div style={{ textAlign: 'center' }}>Kumasi, Ghana</div>
<div style={{ textAlign: 'center' }}>Tel: 0240689619</div>
<div style={{ textAlign: 'center', marginBottom: '10px' }}>
  SALES RECEIPT
</div>
          <div className="r-row"><span>Invoice</span><span>SL-{sale.id}</span></div>
          <div className="r-row"><span>Date</span><span>{new Date(sale.sale_date).toLocaleString()}</span></div>
          <div className="r-row"><span>Customer</span><span>{sale.customer_name || 'Walk-in'}</span></div>
          <div className="r-row"><span>Payment</span><span>{sale.payment_method}</span></div>
          <hr />
          {sale.items.map((it) => (
            <div className="r-row" key={it.id}>
              <span>{it.product_name} x{it.quantity}</span>
              <span>{money(it.quantity * it.price)}</span>
            </div>
          ))}
          <hr />
          <div className="r-row"><span>Discount</span><span>-{money(sale.discount)}</span></div>
          <div className="r-row" style={{ fontWeight: 700 }}><span>TOTAL</span><span>{money(sale.total_amount)}</span></div>
          <hr />
          <div style={{ textAlign: 'center' }}>Thank you for shopping with us!</div>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
          <button className="btn btn-primary" onClick={() => window.print()}><Printer size={14} /> Print Receipt</button>
        </div>
      </div>
    </div>
  )
}
