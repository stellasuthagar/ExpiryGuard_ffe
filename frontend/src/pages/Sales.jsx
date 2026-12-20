import { useEffect, useMemo, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ShoppingCart, Receipt, Package, IndianRupee,
  AlertCircle, CheckCircle2, RefreshCw, CalendarDays
} from 'lucide-react'
import { motion } from 'framer-motion'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

function formatDate(value) {
  if (!value) return '—'

  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

function formatDateTime(value) {
  if (!value) return '—'

  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function Sales() {
  const navigate = useNavigate()

  const [products, setProducts] = useState([])
  const [sales, setSales] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [price, setPrice] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const token = localStorage.getItem('expiryguard_token')

  const selectedProduct = useMemo(
    () => products.find(product => String(product.id) === selectedId),
    [products, selectedId]
  )

  const saleQuantity = Number(quantity)
  const unitPrice = Number(price)

  const totalAmount =
    saleQuantity > 0 && unitPrice >= 0
      ? saleQuantity * unitPrice
      : 0

  const loadData = useCallback(async (showLoader = true) => {
    const currentToken = localStorage.getItem('expiryguard_token')

    if (!currentToken) {
      navigate('/login')
      return false
    }

    if (showLoader) setLoading(true)
    setError('')

    try {
      const headers = {
        Authorization: `Bearer ${currentToken}`
      }

      const [productResponse, salesResponse] = await Promise.all([
        fetch(`${API_URL}/api/products`, { headers }),
        fetch(`${API_URL}/api/sales`, { headers })
      ])

      if (
        productResponse.status === 401 ||
        productResponse.status === 403 ||
        salesResponse.status === 401 ||
        salesResponse.status === 403
      ) {
        localStorage.removeItem('expiryguard_token')
        localStorage.removeItem('expiryguard_seller')
        navigate('/login')
        return false
      }

      const productData = await productResponse.json()
      const salesData = await salesResponse.json()

      if (!productResponse.ok) {
        throw new Error(productData.detail || 'Unable to load inventory.')
      }

      if (!salesResponse.ok) {
        throw new Error(salesData.detail || 'Unable to load sales history.')
      }

      const normalizedProducts = (productData.products || []).map(item => ({
        id: item.id,
        name: item.product_name,
        batch: item.batch_id || `BATCH-${item.id}`,
        quantity: Number(item.quantity),
        sellingPrice: Number(item.selling_price),
        expiryDate: item.expiry_date
      }))

      setProducts(normalizedProducts)
      setSales(salesData.sales || [])

      setSelectedId(currentId => {
        const stillAvailable = normalizedProducts.find(
          product =>
            String(product.id) === currentId &&
            product.quantity > 0
        )

        if (stillAvailable) return currentId

        const firstAvailable = normalizedProducts.find(
          product => product.quantity > 0
        )

        return firstAvailable ? String(firstAvailable.id) : ''
      })

      return true
    } catch (err) {
      setError(err.message || 'Could not connect to ExpiryGuard.')
      return false
    } finally {
      if (showLoader) setLoading(false)
    }
  }, [navigate])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (selectedProduct) {
      setPrice(String(selectedProduct.sellingPrice))
      setQuantity('1')
    } else {
      setPrice('')
    }
  }, [selectedId, selectedProduct])

  const handleSale = async event => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!selectedProduct) {
      setError('Please select a product batch.')
      return
    }

    if (!Number.isInteger(saleQuantity) || saleQuantity <= 0) {
      setError('Enter a valid quantity greater than zero.')
      return
    }

    if (saleQuantity > selectedProduct.quantity) {
      setError(`Only ${selectedProduct.quantity} units are available in this batch.`)
      return
    }

    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      setError('Enter a valid selling price.')
      return
    }

    setSubmitting(true)

    try {
      const response = await fetch(`${API_URL}/api/sales`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          batch_id: selectedProduct.batch,
          product_name: selectedProduct.name,
          quantity_sold: saleQuantity,
          unit_selling_price: unitPrice
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to record this sale.')
      }

      setSuccess(
        `Sale recorded successfully! ${saleQuantity} units sold. Remaining stock: ${data.sale.remaining_quantity}.`
      )

      setQuantity('1')

      // Refresh inventory and sales without hiding the success message.
      await loadData(false)

    } catch (err) {
      setError(err.message || 'Sale could not be recorded.')
    } finally {
      setSubmitting(false)
    }
  }

  const totalUnitsSold = sales.reduce(
    (sum, sale) => sum + Number(sale.quantity_sold || 0),
    0
  )

  const totalRevenue = sales.reduce(
    (sum, sale) => sum + Number(sale.total_amount || 0),
    0
  )

  if (loading) {
    return (
      <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
        <RefreshCw className="mx-auto mb-4 animate-spin text-emerald-700" size={30} />
        <p className="font-semibold text-slate-700">Loading sales data...</p>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#173c2c]">
            Sales & Billing
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Record customer purchases and automatically update your inventory.
          </p>
        </div>

        <button
          onClick={() => loadData()}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      {error && (
        <div className="mb-5 flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={20} className="shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mb-5 flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 size={20} className="shrink-0" />
          {success}
        </div>
      )}

      <div className="mb-7 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <Receipt className="mb-3 text-emerald-700" size={24} />
          <p className="text-sm text-slate-500">Total transactions</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-800">
            {sales.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <Package className="mb-3 text-blue-700" size={24} />
          <p className="text-sm text-slate-500">Units sold</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-800">
            {totalUnitsSold}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <IndianRupee className="mb-3 text-amber-700" size={24} />
          <p className="text-sm text-slate-500">Recorded sales value</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-800">
            ₹{totalRevenue.toLocaleString('en-IN', {
              maximumFractionDigits: 2
            })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_0.85fr]">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
              <ShoppingCart size={23} />
            </div>

            <div>
              <h2 className="font-extrabold text-slate-800">Create a sale</h2>
              <p className="text-xs text-slate-500">
                Select the exact batch being sold.
              </p>
            </div>
          </div>

          <form onSubmit={handleSale} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Product batch
              </label>

              <select
                value={selectedId}
                onChange={event => setSelectedId(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-emerald-600"
                required
              >
                <option value="">Select a product batch</option>

                {products.filter(product => product.quantity > 0).map(product => (
                  <option key={product.id} value={product.id}>
                    {product.name} · Batch {product.batch} · {product.quantity} available
                  </option>
                ))}
              </select>

              {products.every(product => product.quantity <= 0) && (
                <p className="mt-2 text-xs text-amber-700">
                  No stock is currently available for sale. Add inventory first.
                </p>
              )}
            </div>

            {selectedProduct && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-800">
                      {selectedProduct.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Batch: {selectedProduct.batch}
                    </p>
                  </div>

                  <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-emerald-800">
                    {selectedProduct.quantity} units left
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs text-slate-600">
                  <CalendarDays size={15} />
                  Expiry date: {formatDate(selectedProduct.expiryDate)}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Quantity sold
                </label>

                <input
                  type="number"
                  min="1"
                  max={selectedProduct?.quantity || undefined}
                  step="1"
                  value={quantity}
                  onChange={event => setQuantity(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-600"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Selling price per unit (₹)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={event => setPrice(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-600"
                  required
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#123b2b] p-5 text-white">
              <p className="text-sm text-emerald-100">Total bill amount</p>

              <p className="mt-1 text-3xl font-extrabold">
                ₹{totalAmount.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}
              </p>

              <p className="mt-2 text-xs text-emerald-100">
                {saleQuantity || 0} units × ₹{unitPrice || 0} per unit
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || !selectedProduct || products.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#176341] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#123b2b] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  Recording sale...
                </>
              ) : (
                <>
                  <ShoppingCart size={18} />
                  Complete Sale
                </>
              )}
            </button>
          </form>
        </motion.div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="font-extrabold text-slate-800">How billing updates stock</h2>

          <div className="mt-5 space-y-4">
            {[
              'Select the product and its specific batch.',
              'Enter the quantity purchased by the customer.',
              'Confirm the selling price and total bill.',
              'Complete the sale to deduct stock from that batch.'
            ].map((step, index) => (
              <div key={index} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-800">
                  {index + 1}
                </span>

                <p className="pt-1 text-sm leading-6 text-slate-600">
                  {step}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-7 rounded-xl border border-amber-100 bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-900">
              Batch-level stock control
            </p>

            <p className="mt-1 text-xs leading-5 text-amber-800">
              Only the selected batch is reduced. Other batches of the same product remain unchanged.
              Expired batches cannot be sold through the sales API.
            </p>
          </div>

          <Link
            to="/inventory"
            className="mt-5 inline-flex text-sm font-bold text-emerald-800 hover:underline"
          >
            View inventory →
          </Link>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-extrabold text-slate-800">Recent sales</h2>
            <p className="mt-1 text-xs text-slate-500">
              Your recorded billing transactions.
            </p>
          </div>

          <Receipt className="text-emerald-700" size={23} />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left">
            <thead className="bg-[#f8faf8] text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Quantity</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {sales.map((sale, index) => (
                <tr key={sale.id || index}>
                  <td className="px-4 py-4 text-sm font-semibold text-slate-800">
                    {sale.product_name}
                  </td>

                  <td className="px-4 py-4 text-sm text-slate-500">
                    {sale.batch_id}
                  </td>

                  <td className="px-4 py-4 text-sm text-slate-600">
                    {sale.quantity_sold}
                  </td>

                  <td className="px-4 py-4 text-sm font-bold text-emerald-800">
                    ₹{Number(sale.total_amount || 0).toLocaleString('en-IN')}
                  </td>

                  <td className="px-4 py-4 text-xs text-slate-500">
                    {formatDateTime(sale.created_at)}
                  </td>
                </tr>
              ))}

              {sales.length === 0 && (
                <tr>
                  <td colSpan="5" className="py-10 text-center text-sm text-slate-400">
                    No sales recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default Sales