import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Package, Clock3, Tags, Bell, BarChart3,
  Settings, Search, Plus, AlertTriangle, ShoppingBasket,
  Boxes, Menu, Leaf, CalendarDays, Sparkles, X,
  TrendingDown, IndianRupee, Store, ArrowUpRight, ChevronRight,
  RefreshCw, ShoppingCart
} from 'lucide-react'

import SalesPage from '../pages/Sales'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Inventory', path: '/inventory', icon: Package },
  { label: 'Sales & Billing', path: '/sales', icon: ShoppingCart },
  { label: 'Expiry Monitoring', path: '/expiry', icon: Clock3 },
  { label: 'Discounts', path: '/discounts', icon: Tags },
  { label: 'Notifications', path: '/notifications', icon: Bell },
  { label: 'Reports', path: '/reports', icon: BarChart3 },
  { label: 'Settings', path: '/settings', icon: Settings }
]

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/inventory': 'Inventory',
  '/sales': 'Sales & Billing',
  '/expiry': 'Expiry Monitoring',
  '/discounts': 'Discounts',
  '/notifications': 'Notifications',
  '/reports': 'Reports',
  '/settings': 'Settings'
}

function getDaysRemaining(expiryDate) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const expiry = new Date(`${expiryDate}T00:00:00`)
  return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24))
}

function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

function getProductStatus(product) {
  if (product.days < 0) return 'Expired'
  if (product.days <= 7) return 'Critical'
  if (product.days <= 30) return 'Expiring Soon'
  if (product.quantity <= product.minStock) return 'Low Stock'
  return 'Good'
}

const statusStyle = {
  Expired: 'bg-rose-100 text-rose-800',
  Critical: 'bg-rose-50 text-rose-700',
  'Expiring Soon': 'bg-amber-50 text-amber-700',
  'Low Stock': 'bg-blue-50 text-blue-700',
  Good: 'bg-emerald-50 text-emerald-700'
}

function SectionTitle({ title, description, children }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold text-[#173c2c]">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      {children}
    </div>
  )
}

function ProductTable({ items }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
      <table className="w-full min-w-[700px] text-left">
        <thead className="bg-[#f8faf8] text-xs uppercase tracking-wider text-slate-400">
          <tr>
            <th className="px-6 py-4">Product</th>
            <th className="px-6 py-4">Batch ID</th>
            <th className="px-6 py-4">Quantity</th>
            <th className="px-6 py-4">Expiry date</th>
            <th className="px-6 py-4">Status</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {items.map(product => (
            <tr key={product.id} className="transition hover:bg-emerald-50/40">
              <td className="px-6 py-4">
                <p className="font-semibold text-sm text-slate-800">
                  {product.name}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {product.category}
                </p>
              </td>

              <td className="px-6 py-4 text-sm text-slate-500">
                {product.batch}
              </td>

              <td className="px-6 py-4 text-sm font-semibold text-slate-700">
                {product.quantity} units
              </td>

              <td className="px-6 py-4">
                <p className="text-sm text-slate-700">
                  {formatDate(product.expiryDate)}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {product.days < 0
                    ? `${Math.abs(product.days)} days overdue`
                    : `${product.days} days remaining`}
                </p>
              </td>

              <td className="px-6 py-4">
                <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusStyle[product.status]}`}>
                  {product.status}
                </span>
              </td>
            </tr>
          ))}

          {items.length === 0 && (
            <tr>
              <td colSpan="5" className="py-12 text-center text-sm text-slate-400">
                No products found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

function InfoCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <Icon className="mb-4 text-emerald-700" size={23} />
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-slate-800">{value}</p>
    </div>
  )
}

function DashboardHome({ products, seller, voiceAlertsEnabled, onToggleVoiceAlerts, isAutoSpeaking, onStopAutoSpeaking, voiceAlertMessage }) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const totalStock = products.reduce((sum, p) => sum + p.quantity, 0)
  const expiring = products.filter(p => p.days >= 0 && p.days <= 7)
  const lowStock = products.filter(p => p.quantity <= p.minStock)
  const expired = products.filter(p => p.days < 0)

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  const stats = [
    {
      label: 'Product Batches',
      value: products.length,
      detail: 'Registered inventory batches',
      icon: ShoppingBasket,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50'
    },
    {
      label: 'Stock Units',
      value: totalStock.toLocaleString('en-IN'),
      detail: 'Units currently available',
      icon: Boxes,
      color: 'text-blue-700',
      bg: 'bg-blue-50'
    },
    {
      label: 'Expiring Soon',
      value: expiring.length,
      detail: 'Within the next 7 days',
      icon: Clock3,
      color: 'text-amber-700',
      bg: 'bg-amber-50'
    },
    {
      label: 'Low Stock Batches',
      value: lowStock.length,
      detail: 'At or below minimum quantity',
      icon: AlertTriangle,
      color: 'text-rose-700',
      bg: 'bg-rose-50'
    }
  ]

  return (
    <>
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative mb-8 overflow-hidden rounded-[26px] bg-gradient-to-r from-[#123b2b] via-[#176341] to-[#24865a] p-7 text-white shadow-xl md:p-9"
      >
        <div className="pointer-events-none absolute -right-10 -top-24 h-80 w-80 rounded-full border-[45px] border-white/5" />

        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-2 text-sm text-emerald-100">
            <CalendarDays size={16} /> Your store overview
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-4xl">
            Good day, {seller?.seller_name || 'Seller'}! 👋
          </h1>

          <p className="mt-3 text-sm leading-7 text-emerald-100 md:text-base">
            Stay ahead of expiry dates, manage your grocery stock and keep your business moving.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => navigate('/add-product')}
              className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#174b35] shadow-lg transition hover:bg-emerald-50"
            >
              <Plus size={17} className="mr-2 inline" /> Add Product
            </button>

            <button
              onClick={() => navigate('/expiry')}
              className="rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              View expiry alerts <ArrowUpRight size={16} className="ml-1 inline" />
            </button>
          </div>
        </div>
      </motion.section>

      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon

          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              whileHover={{ y: -5 }}
              className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${stat.bg} ${stat.color}`}>
                <Icon size={22} />
              </div>

              <p className="mt-5 text-sm text-slate-500">{stat.label}</p>
              <h2 className="mt-1 text-3xl font-extrabold text-slate-800">
                {stat.value}
              </h2>
              <p className="mt-3 text-xs text-slate-400">{stat.detail}</p>
            </motion.div>
          )
        })}
      </div>

      <div className="mb-8 grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-amber-100 bg-gradient-to-r from-amber-50 to-orange-50 p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white p-3 text-amber-600">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="font-extrabold text-amber-950">
                Expiry attention required
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                {expiring.length} batches expire within 7 days.
                {expired.length > 0 && ` ${expired.length} batches are already expired.`}
              </p>
            </div>
          </div>

          <button onClick={() => navigate('/expiry')} className="mt-5 text-sm font-bold text-amber-800">
            Review expiring products <ChevronRight className="inline" size={17} />
          </button>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-purple-50 p-3 text-purple-700">
              <Tags size={24} />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-800">Discount suggestions</h3>
              <p className="mt-1 text-sm text-slate-500">
                Review products approaching expiry.
              </p>
            </div>
          </div>

          <button onClick={() => navigate('/discounts')} className="mt-5 text-sm font-bold text-[#176341]">
            View suggestions <ChevronRight className="inline" size={17} />
          </button>
        </div>
      </div>

      <section className="mb-8 rounded-2xl border border-rose-100 bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-rose-50 p-3 text-rose-700">
              <AlertTriangle size={23} />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-800">Low-stock alerts</h3>
              <p className="mt-1 text-sm text-slate-500">
                {lowStock.length === 0
                  ? 'All products are above their minimum stock levels.'
                  : `${lowStock.length} product ${lowStock.length === 1 ? 'batch needs' : 'batches need'} restocking.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleVoiceAlerts}
              className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                voiceAlertsEnabled
                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                  : 'bg-[#174b35] text-white hover:bg-[#103b29]'
              }`}
            >
              {voiceAlertsEnabled ? '🔊 Voice alerts enabled' : '🔊 Enable voice alerts'}
            </button>
            {isAutoSpeaking && (
              <button
                type="button"
                onClick={onStopAutoSpeaking}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Stop voice
              </button>
            )}
          </div>
        </div>

        {voiceAlertMessage && (
          <p role="status" className="mt-3 text-xs text-slate-500">{voiceAlertMessage}</p>
        )}

        {lowStock.length > 0 && (
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {lowStock.map(product => (
              <div
                key={product.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-rose-100 bg-rose-50/60 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-800">{product.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{product.batch}</p>
                  <p className="mt-1 text-xs text-rose-700">
                    Minimum stock: {product.minStock} units
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-2xl font-extrabold text-rose-700">{product.quantity}</p>
                  <p className="text-[11px] font-semibold text-rose-600">units left</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <SectionTitle
        title="Recent Inventory"
        description="Monitor your grocery batches and expiry dates."
      >
        <Link to="/inventory" className="text-sm font-bold text-emerald-800">
          View all inventory →
        </Link>
      </SectionTitle>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search products..."
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-600 sm:max-w-sm"
        />
      </div>

      <ProductTable items={filtered.slice(0, 5)} />
    </>
  )
}

function InventoryPage({ products }) {
  const [search, setSearch] = useState('')

  const filtered = products.filter(p =>
    `${p.name} ${p.batch} ${p.category}`.toLowerCase().includes(search.toLowerCase())
  )

  const totalStock = products.reduce((sum, p) => sum + p.quantity, 0)
  const lowStock = products.filter(p => p.quantity <= p.minStock)

  return (
    <>
      <SectionTitle
        title="Inventory Management"
        description="View your grocery products and individual batches."
      >
        <Link to="/add-product" className="rounded-xl bg-[#174b35] px-5 py-3 text-sm font-bold text-white hover:bg-[#103b29]">
          <Plus className="mr-2 inline" size={17} /> Add Product
        </Link>
      </SectionTitle>

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <InfoCard icon={Package} label="Product batches" value={products.length} />
        <InfoCard icon={Boxes} label="Stock units" value={totalStock} />
        <InfoCard icon={TrendingDown} label="Low stock batches" value={lowStock.length} />
      </div>

      <div className="relative mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search inventory..."
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-600 sm:max-w-sm"
        />
      </div>

      <ProductTable items={filtered} />
    </>
  )
}

function ExpiryPage({ products }) {
  const expiring = products.filter(p => p.days <= 7)

  return (
    <>
      <SectionTitle
        title="Expiry Monitoring"
        description="Identify products approaching or past their expiry dates."
      />

      <div className="mb-6 rounded-2xl border border-amber-100 bg-amber-50 p-5">
        <div className="flex items-center gap-3">
          <AlertTriangle className="text-amber-700" size={25} />
          <div>
            <p className="font-bold text-amber-950">Products requiring attention</p>
            <p className="text-sm text-amber-800">
              {expiring.length} batches are expired or expire within 7 days.
            </p>
          </div>
        </div>
      </div>

      <ProductTable items={expiring} />
    </>
  )
}

function DiscountsPage({ products }) {
  const eligible = products.filter(p => p.days >= 0 && p.days <= 30)

  return (
    <>
      <SectionTitle
        title="Discount Management"
        description="Review suggestions for products approaching expiry."
      />

      <div className="mb-6 rounded-2xl border border-purple-100 bg-purple-50 p-5 text-sm text-purple-900">
        <Tags className="mb-2" size={24} />
        <p className="font-bold">Seller approval required</p>
        <p className="mt-1">
          These batches are approaching expiry. Review them before deciding on a discount.
          Expired products must never be discounted.
        </p>
      </div>

      <div className="space-y-4">
        {eligible.map(product => (
          <div key={product.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div>
              <h3 className="font-bold text-slate-800">{product.name}</h3>
              <p className="mt-1 text-sm text-slate-500">
                Batch {product.batch} · {product.days} days remaining
              </p>
            </div>

            <span className="w-fit rounded-full bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800">
              Review discount
            </span>
          </div>
        ))}

        {eligible.length === 0 && (
          <p className="rounded-xl bg-white p-6 text-slate-500">
            No batches currently qualify for expiry-based discount review.
          </p>
        )}
      </div>
    </>
  )
}

/* UPDATED NOTIFICATIONS PAGE WITH VOICE ANNOUNCEMENTS */

function NotificationsPage({ products }) {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speechError, setSpeechError] = useState('')

  const alerts = products.flatMap(product => {
    const result = []

    if (product.days < 0) {
      result.push({
        id: `${product.id}-expired`,
        title: 'Product has expired',
        detail: `${product.name} · Batch ${product.batch}`,
        type: 'Expired product',
        message: `Attention. ${product.name}, batch ${product.batch}, has expired. Remove it from sale immediately.`,
        icon: AlertTriangle,
        tone: 'rose'
      })
    } else if (product.days <= 7) {
      result.push({
        id: `${product.id}-expiry`,
        title: 'Product approaching expiry',
        detail: `${product.name} · Batch ${product.batch} · ${product.days} days remaining`,
        type: 'Expiry alert',
        message: `Expiry alert. ${product.name}, batch ${product.batch}, will expire in ${product.days} days. Please review this batch.`,
        icon: Clock3,
        tone: 'amber'
      })
    }

    if (product.quantity <= product.minStock) {
      result.push({
        id: `${product.id}-stock`,
        title: 'Low stock detected',
        detail: `${product.name} · ${product.quantity} units available · Minimum stock ${product.minStock}`,
        type: 'Stock alert',
        message: `Low stock alert. ${product.name} has only ${product.quantity} units remaining. The minimum stock level is ${product.minStock}.`,
        icon: Package,
        tone: 'blue'
      })
    }

    return result
  })

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const speakAlerts = () => {
    setSpeechError('')

    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      setSpeechError('Voice announcements are not supported by this browser. Please use Chrome or Edge.')
      return
    }

    if (alerts.length === 0) {
      setSpeechError('There are no active alerts to announce.')
      return
    }

    window.speechSynthesis.cancel()

    const announcement = alerts.map((alert, index) =>
      `Alert ${index + 1}. ${alert.message}`
    ).join(' ')

    const utterance = new SpeechSynthesisUtterance(
      `ExpiryGuard store notifications. You have ${alerts.length} active ${alerts.length === 1 ? 'alert' : 'alerts'}. ${announcement}`
    )

    utterance.lang = 'en-IN'
    utterance.rate = 0.95
    utterance.pitch = 1
    utterance.volume = 1

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => {
      setIsSpeaking(false)
      setSpeechError('The voice announcement could not be played. Check your device audio and try again.')
    }

    setIsSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsSpeaking(false)
  }

  return (
    <>
      <SectionTitle
        title="Notifications"
        description="Review important stock and expiry alerts for your store."
      />

      <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-r from-[#123b2b] via-[#176341] to-[#24865a] p-6 text-white shadow-lg md:p-7">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-emerald-100">
              <Bell size={18} />
              <span className="text-sm font-semibold">Voice notification centre</span>
            </div>
            <h2 className="mt-3 text-xl font-extrabold md:text-2xl">
              Hear your store alerts
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-100">
              Listen to expiry and low-stock notifications instead of checking each alert manually.
            </p>
            <p className="mt-2 text-xs text-emerald-200">
              {alerts.length} active {alerts.length === 1 ? 'alert' : 'alerts'} ready to announce
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={speakAlerts}
              disabled={alerts.length === 0}
              className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#174b35] shadow-md transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="mr-2 inline-block">🔊</span>
              {isSpeaking ? 'Replay Alerts' : 'Speak All Alerts'}
            </button>

            <button
              type="button"
              onClick={stopSpeaking}
              disabled={!isSpeaking}
              className="rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Stop
            </button>
          </div>
        </div>

        {isSpeaking && (
          <div className="mt-5 flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white">
            <span className="flex h-3 w-3 animate-pulse rounded-full bg-emerald-300" />
            Speaking your store notifications...
          </div>
        )}

        {speechError && (
          <p role="alert" className="mt-4 rounded-xl bg-rose-500/20 px-4 py-3 text-sm text-white">
            {speechError}
          </p>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800">Active alerts</h2>
          <p className="mt-1 text-sm text-slate-500">
            Resolve these items to keep your inventory healthy.
          </p>
        </div>

        <span className="rounded-full bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800">
          {alerts.length} {alerts.length === 1 ? 'notification' : 'notifications'}
        </span>
      </div>

      <div className="space-y-4">
        {alerts.map(alert => {
          const Icon = alert.icon

          const iconStyle = alert.tone === 'rose'
            ? 'bg-rose-50 text-rose-700'
            : alert.tone === 'blue'
              ? 'bg-blue-50 text-blue-700'
              : 'bg-amber-50 text-amber-700'

          return (
            <div
              key={alert.id}
              className="flex gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className={`h-fit rounded-xl p-3 ${iconStyle}`}>
                <Icon size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-slate-800">{alert.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{alert.detail}</p>

                <span className="mt-3 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {alert.type}
                </span>
              </div>
            </div>
          )
        })}

        {alerts.length === 0 && (
          <div className="rounded-2xl border border-emerald-100 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Bell size={28} />
            </div>

            <h3 className="mt-4 font-bold text-slate-800">All clear!</h3>

            <p className="mt-2 text-sm text-slate-500">
              No stock or expiry alerts at the moment. Your inventory looks good.
            </p>
          </div>
        )}
      </div>
    </>
  )
}

function ReportsPage({ products }) {
  const totalStock = products.reduce((sum, p) => sum + p.quantity, 0)
  const expiring = products.filter(p => p.days >= 0 && p.days <= 30).length
  const expired = products.filter(p => p.days < 0).length

  return (
    <>
      <SectionTitle
        title="Reports & Analytics"
        description="Understand your store's inventory health and stock distribution."
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <BarChart3 className="mb-4 text-emerald-700" size={26} />
          <h3 className="font-bold text-slate-800">Inventory summary</h3>
          <p className="mt-2 text-sm text-slate-500">
            {products.length} product batches and {totalStock} available stock units.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <TrendingDown className="mb-4 text-amber-700" size={26} />
          <h3 className="font-bold text-slate-800">Expiry overview</h3>
          <p className="mt-2 text-sm text-slate-500">
            {expiring} batches expire within 30 days. {expired} batches are already expired.
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-5 text-sm text-blue-900">
        Inventory figures are calculated from your saved product batches.
        Detailed charts and downloadable reports can be added next.
      </div>
    </>
  )
}

function SettingsPage({ seller }) {
  return (
    <>
      <SectionTitle
        title="Store Settings"
        description="View your store profile and inventory preferences."
      />

      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <Store className="mb-3 text-emerald-700" size={24} />
          <h3 className="font-bold text-slate-800">Store profile</h3>

          <p className="mt-2 text-sm text-slate-500">
            Store: {seller?.store_name || 'Not provided'}
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Seller: {seller?.seller_name || 'Seller'}
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Email: {seller?.email || 'Not available'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <Bell className="mb-3 text-emerald-700" size={24} />
          <h3 className="font-bold text-slate-800">Alert preferences</h3>
          <p className="mt-1 text-sm text-slate-500">
            Category-specific expiry warning periods and low-stock settings will be configured here.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <IndianRupee className="mb-3 text-emerald-700" size={24} />
          <h3 className="font-bold text-slate-800">Discount preferences</h3>
          <p className="mt-1 text-sm text-slate-500">
            Configure discount tiers for products approaching expiry.
          </p>
        </div>
      </div>
    </>
  )
}

function Dashboard() {
  const location = useLocation()
  const navigate = useNavigate()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [products, setProducts] = useState([])
  const [seller, setSeller] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [voiceAlertsEnabled, setVoiceAlertsEnabled] = useState(false)
  const [isAutoSpeaking, setIsAutoSpeaking] = useState(false)
  const [voiceAlertMessage, setVoiceAlertMessage] = useState('')
  const announcedLowStockRef = useRef(new Set())

  const active = pageTitles[location.pathname] || 'Dashboard'

  const fetchProducts = async () => {
    const token = localStorage.getItem('expiryguard_token')

    if (!token) {
      navigate('/login')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_URL}/api/products`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('expiryguard_token')
        localStorage.removeItem('expiryguard_seller')
        navigate('/login')
        return
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to load your inventory.')
      }

      const normalizedProducts = (data.products || []).map(item => {
        const product = {
          id: item.id,
          name: item.product_name,
          category: item.category,
          batch: item.batch_id || `BATCH-${item.id}`,
          quantity: Number(item.quantity),
          minStock: Number(item.min_stock),
          purchasePrice: Number(item.purchase_price),
          sellingPrice: Number(item.selling_price),
          manufacturingDate: item.manufacturing_date,
          expiryDate: item.expiry_date,
          days: getDaysRemaining(item.expiry_date)
        }

        return {
          ...product,
          status: getProductStatus(product)
        }
      })

      setProducts(normalizedProducts)

      const savedSeller = localStorage.getItem('expiryguard_seller')

      if (savedSeller) {
        try {
          setSeller(JSON.parse(savedSeller))
        } catch {
          setSeller(null)
        }
      }

    } catch (err) {
      setError(err.message || 'Could not connect to the backend.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [location.pathname])

  // Announce each product once when it enters the low-stock state.
  // The seller must enable voice alerts with a button click first because browsers
  // can block speech until the user interacts with the page.
  useEffect(() => {
    const currentLowStock = products.filter(product => product.quantity <= product.minStock)
    const currentLowStockIds = new Set(currentLowStock.map(product => String(product.id)))

    // If stock is replenished, allow a future low-stock event to be announced again.
    announcedLowStockRef.current.forEach(id => {
      if (!currentLowStockIds.has(id)) announcedLowStockRef.current.delete(id)
    })

    if (!voiceAlertsEnabled || currentLowStock.length === 0) return

    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      setVoiceAlertMessage('Voice alerts are not supported in this browser. Please use Chrome or Edge.')
      return
    }

    const newlyLowStock = currentLowStock.filter(product => {
      const id = String(product.id)
      if (announcedLowStockRef.current.has(id)) return false
      announcedLowStockRef.current.add(id)
      return true
    })

    if (newlyLowStock.length === 0) return

    const announcement = newlyLowStock.map(product =>
      `${product.name} has ${product.quantity} units remaining. The minimum stock level is ${product.minStock}.`
    ).join(' ')

    const utterance = new SpeechSynthesisUtterance(
      `ExpiryGuard low stock alert. ${announcement}`
    )
    utterance.lang = 'en-IN'
    utterance.rate = 0.95
    utterance.pitch = 1
    utterance.volume = 1
    utterance.onstart = () => setIsAutoSpeaking(true)
    utterance.onend = () => setIsAutoSpeaking(false)
    utterance.onerror = () => {
      setIsAutoSpeaking(false)
      setVoiceAlertMessage('Could not play the voice alert. Check your device audio.')
    }

    setVoiceAlertMessage(`Voice alert announced for ${newlyLowStock.length} low-stock ${newlyLowStock.length === 1 ? 'product' : 'products'}.`)
    setIsAutoSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }, [products, voiceAlertsEnabled])

  const toggleVoiceAlerts = () => {
    setVoiceAlertMessage('')
    setVoiceAlertsEnabled(enabled => {
      if (enabled && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        setIsAutoSpeaking(false)
      }
      return !enabled
    })
  }

  const stopAutoSpeaking = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    setIsAutoSpeaking(false)
  }

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    }
  }, [])

  const renderPage = () => {
    switch (location.pathname) {
      case '/inventory':
        return <InventoryPage products={products} />

      case '/sales':
        return <SalesPage />

      case '/expiry':
        return <ExpiryPage products={products} />

      case '/discounts':
        return <DiscountsPage products={products} />

      case '/notifications':
        return <NotificationsPage products={products} />

      case '/reports':
        return <ReportsPage products={products} />

      case '/settings':
        return <SettingsPage seller={seller} />

      default:
        return <DashboardHome products={products} seller={seller} voiceAlertsEnabled={voiceAlertsEnabled} onToggleVoiceAlerts={toggleVoiceAlerts} isAutoSpeaking={isAutoSpeaking} onStopAutoSpeaking={stopAutoSpeaking} voiceAlertMessage={voiceAlertMessage} />
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f8f5] text-[#183b2c] md:flex">

      {sidebarOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
        />
      )}

      <motion.aside
        initial={{ x: -50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className={`${sidebarOpen ? 'flex' : 'hidden'} fixed left-0 top-0 z-40 h-screen w-64 flex-col bg-[#123b2b] text-white shadow-2xl md:sticky md:flex`}
      >
        <Link to="/dashboard" className="flex items-center gap-3 px-7 py-7">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#d6f0dc] text-[#123b2b]">
            <Leaf size={25} />
          </div>

          <div>
            <h1 className="text-xl font-extrabold">ExpiryGuard</h1>
            <p className="text-[10px] tracking-wider text-emerald-200">
              SMART GROCERY MANAGEMENT
            </p>
          </div>
        </Link>

        <div className="mt-5 px-5">
          <p className="mb-4 px-3 text-[10px] uppercase tracking-[0.2em] text-emerald-300">
            Workspace
          </p>

          <nav className="space-y-2">
            {navItems.map(item => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                      isActive
                        ? 'bg-[#d6f0dc] font-bold text-[#123b2b] shadow-lg'
                        : 'text-emerald-100 hover:bg-white/10'
                    }`
                  }
                >
                  <Icon size={19} />
                  {item.label}

                  {item.label === 'Notifications' && (
                    <span className="ml-auto rounded-full bg-rose-500 px-2 py-1 text-[10px] text-white">
                      {products.filter(p => p.days <= 7 || p.quantity <= p.minStock).length}
                    </span>
                  )}
                </NavLink>
              )
            })}
          </nav>
        </div>

        <div className="mt-auto p-5">
          <Link
            to="/add-product"
            className="mb-4 flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#174b35] transition hover:bg-emerald-50"
          >
            <Plus size={18} /> Add Product
          </Link>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-emerald-700/70 to-emerald-900/50 p-4">
            <Sparkles className="text-emerald-200" size={21} />
            <p className="mt-3 text-sm font-bold">Reduce food waste</p>
            <p className="mt-2 text-xs leading-5 text-emerald-100">
              Track every batch. Act before products expire.
            </p>
          </div>

          <p className="mt-5 px-2 text-[10px] text-emerald-300">
            EXPIRYGUARD · GROCERY EDITION
          </p>
        </div>
      </motion.aside>

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-100 bg-white/90 px-5 backdrop-blur-xl md:px-9">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              {sidebarOpen ? <X /> : <Menu />}
            </button>

            <div>
              <p className="text-[11px] text-slate-400">Workspace / {active}</p>
              <h2 className="text-lg font-extrabold">{active}</h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchProducts}
              title="Refresh inventory"
              className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
            >
              <RefreshCw size={18} />
            </button>

            <Link
              to="/notifications"
              className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100"
            >
              <Bell size={20} />
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500" />
            </Link>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d6f0dc] font-bold text-[#123b2b]">
              {(seller?.seller_name || 'S').charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1550px] p-5 md:p-9">
          {loading ? (
            <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
              <RefreshCw className="mx-auto mb-4 animate-spin text-emerald-700" size={30} />
              <p className="font-semibold text-slate-700">Loading your inventory...</p>
              <p className="mt-2 text-sm text-slate-400">Connecting to ExpiryGuard database.</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-100 bg-white p-8 text-center shadow-sm">
              <AlertTriangle className="mx-auto mb-3 text-rose-600" size={30} />
              <h3 className="font-bold text-slate-800">Unable to load inventory</h3>
              <p className="mt-2 text-sm text-rose-600">{error}</p>

              <button
                onClick={fetchProducts}
                className="mt-5 rounded-xl bg-[#174b35] px-5 py-3 text-sm font-bold text-white"
              >
                Try again
              </button>
            </div>
          ) : (
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {renderPage()}
            </motion.div>
          )}

          <footer className="mt-10 pb-4 text-center text-xs text-slate-400">
            ExpiryGuard · Smarter grocery inventory, less wastage.
          </footer>
        </div>
      </main>
    </div>
  )
}

export default Dashboard