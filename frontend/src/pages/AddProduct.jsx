
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Leaf, ArrowLeft, UploadCloud, ImagePlus, ScanSearch,
  CalendarDays, Package, CheckCircle2,
  AlertCircle, X, Sparkles
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

const initialForm = {
  productName: '',
  category: '',
  batchId: '',
  quantity: '',
  minStock: '',
  purchasePrice: '',
  sellingPrice: '',
  manufacturingDate: '',
  expiryDate: ''
}

function AddProduct() {
  const navigate = useNavigate()

  const [form, setForm] = useState(initialForm)
  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState('')
  const [ocrMessage, setOcrMessage] = useState('')
  const [ocrLoading, setOcrLoading] = useState(false)
  const [ocrCandidates, setOcrCandidates] = useState([])
  const [saving, setSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setSaveSuccess(false)
  }

  const uploadImage = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setOcrMessage('Please upload a valid image file.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setOcrMessage('Image size must be below 10 MB.')
      return
    }

    if (preview) URL.revokeObjectURL(preview)

    setImage(file)
    setPreview(URL.createObjectURL(file))
    setOcrMessage('Image uploaded. Click the scan button to extract dates.')
    setOcrCandidates([])
    setSaveSuccess(false)
  }

  const removeImage = () => {
    if (preview) URL.revokeObjectURL(preview)

    setImage(null)
    setPreview('')
    setOcrMessage('')
    setOcrCandidates([])
  }

  const runOCR = async () => {
    if (!image) {
      setOcrMessage('Upload a package image first.')
      return
    }

    setOcrLoading(true)
    setOcrMessage('')
    setOcrCandidates([])

    try {
      const formData = new FormData()
      formData.append('file', image)

      const response = await fetch(`${API_URL}/api/ocr/scan`, {
        method: 'POST',
        body: formData
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.detail || 'Unable to scan the image.')
      }

      const candidates = result.date_candidates || []
      setOcrCandidates(candidates)

      const manufacturingCandidates = candidates.filter(
        item => item.suggested_field === 'manufacturing_date'
      )

      const expiryCandidates = candidates.filter(
        item => item.suggested_field === 'expiry_date'
      )

      const unknownCandidates = candidates.filter(
        item => item.suggested_field === 'unknown'
      )

      let updatedForm = { ...form }
      let messages = []

      if (manufacturingCandidates.length === 1) {
        updatedForm.manufacturingDate =
          manufacturingCandidates[0].normalized_date
        messages.push('Manufacturing date detected.')
      } else if (manufacturingCandidates.length > 1) {
        messages.push('Multiple MFG dates found. Please select one below.')
      } else {
        messages.push('MFG date not identified. Enter it manually.')
      }

      if (expiryCandidates.length === 1) {
        updatedForm.expiryDate =
          expiryCandidates[0].normalized_date
        messages.push('Expiry date detected.')
      } else if (expiryCandidates.length > 1) {
        messages.push('Multiple EXP dates found. Please select one below.')
      } else {
        messages.push('EXP date not identified. Enter it manually.')
      }

      setForm(updatedForm)

      if (unknownCandidates.length > 0) {
        messages.push('Some dates need manual assignment.')
      }

      if (candidates.length === 0) {
        setOcrMessage(
          'No dates could be identified. Please enter both dates manually or try a clearer image.'
        )
      } else {
        setOcrMessage(messages.join(' '))
      }

    } catch (error) {
      console.error('OCR Error:', error)
      setOcrMessage(
        error.message || 'OCR scanning failed. Please try again.'
      )
    } finally {
      setOcrLoading(false)
    }
  }

  const applyCandidate = (field, date) => {
    setForm(prev => ({
      ...prev,
      [field]: date
    }))

    setSaveSuccess(false)

    setOcrMessage(
      `${field === 'manufacturingDate' ? 'Manufacturing' : 'Expiry'} date selected. Please verify it before saving.`
    )
  }

  const submit = async (e) => {
    e.preventDefault()

    if (!form.manufacturingDate || !form.expiryDate) {
      setOcrMessage('Please enter both manufacturing and expiry dates.')
      return
    }

    if (form.expiryDate < form.manufacturingDate) {
      setOcrMessage(
        'Expiry date cannot be earlier than manufacturing date.'
      )
      return
    }

    const token = localStorage.getItem('expiryguard_token')

    if (!token) {
      setOcrMessage('Your session has expired. Please log in again.')
      return
    }

    const payload = {
      product_name: form.productName.trim(),
      category: form.category,
      batch_id: form.batchId.trim() || null,
      quantity: Number(form.quantity),
      min_stock: Number(form.minStock),
      purchase_price: Number(form.purchasePrice),
      selling_price: Number(form.sellingPrice),
      manufacturing_date: form.manufacturingDate,
      expiry_date: form.expiryDate
    }

    setSaving(true)
    setSaveSuccess(false)
    setOcrMessage('Saving product to your inventory...')

    try {
      const response = await fetch(`${API_URL}/api/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      const result = await response.json()

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Session expired. Please log in again.')
        }
        throw new Error(
          result.detail || 'Unable to save the product.'
        )
      }

      setSaveSuccess(true)
      setOcrMessage(
        `${result.product.product_name} was successfully saved to your inventory!`
      )

      setForm(initialForm)
      setImage(null)

      if (preview) URL.revokeObjectURL(preview)
      setPreview('')
      setOcrCandidates([])

    } catch (error) {
      console.error('Product Save Error:', error)
      setOcrMessage(error.message || 'Product saving failed.')
    } finally {
      setSaving(false)
    }
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100'

  const labelClass =
    'mb-2 block text-sm font-semibold text-slate-700'

  return (
    <div className="min-h-screen bg-[#f5f8f5] text-slate-800">

      <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-slate-100 bg-white/90 px-5 backdrop-blur-xl md:px-9">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="rounded-xl bg-[#174b35] p-2.5 text-white">
            <Leaf size={22} />
          </div>
          <div>
            <h1 className="font-extrabold text-[#174b35]">ExpiryGuard</h1>
            <p className="text-[10px] tracking-wider text-slate-400">
              SMART GROCERY MANAGEMENT
            </p>
          </div>
        </Link>

        <Link
          to="/dashboard"
          className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-emerald-700"
        >
          <ArrowLeft size={17} /> Back to dashboard
        </Link>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 md:px-8">

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
        >

          <div className="mb-7">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800">
              <Sparkles size={14} /> INVENTORY MANAGEMENT
            </div>

            <h2 className="text-3xl font-extrabold tracking-tight text-[#173c2c]">
              Add a grocery product
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Upload the package image, scan its dates and enter your stock details.
            </p>
          </div>

          <form
            onSubmit={submit}
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5"
          >

            <section className="space-y-5 lg:col-span-2">

              <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">

                <div className="mb-5 flex items-center gap-3">
                  <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                    <ImagePlus size={22} />
                  </div>

                  <div>
                    <h3 className="font-extrabold">Package image</h3>
                    <p className="text-xs text-slate-400">
                      Upload a clear photo of the expiry label
                    </p>
                  </div>
                </div>

                {!preview ? (
                  <label className="flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 p-6 text-center transition hover:border-emerald-500 hover:bg-emerald-50">

                    <div className="mb-4 rounded-2xl bg-white p-4 text-emerald-700 shadow-sm">
                      <UploadCloud size={30} />
                    </div>

                    <p className="font-bold text-slate-700">
                      Click to upload an image
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      PNG, JPG or JPEG (Maximum 10 MB)
                    </p>

                    <input
                      type="file"
                      accept="image/*"
                      onChange={uploadImage}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">

                    <img
                      src={preview}
                      alt="Uploaded grocery package"
                      className="h-64 w-full object-contain"
                    />

                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute right-3 top-3 rounded-full bg-white p-2 text-rose-600 shadow-md hover:bg-rose-50"
                    >
                      <X size={17} />
                    </button>

                    <div className="flex items-center gap-2 border-t border-slate-100 bg-white p-3 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 size={16} /> Image uploaded
                    </div>

                  </div>
                )}

                <button
                  type="button"
                  onClick={runOCR}
                  disabled={ocrLoading || !image}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174b35] py-3.5 text-sm font-bold text-white transition hover:bg-[#103b29] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <ScanSearch size={18} />
                  {ocrLoading ? 'Scanning image...' : 'Scan dates with OCR'}
                </button>

                {ocrLoading && (
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-emerald-100">
                    <motion.div
                      className="h-full rounded-full bg-emerald-600"
                      animate={{ x: ['-100%', '100%'] }}
                      transition={{
                        repeat: Infinity,
                        duration: 1.2,
                        ease: 'linear'
                      }}
                      style={{ width: '50%' }}
                    />
                  </div>
                )}

                <p className="mt-3 text-xs leading-5 text-slate-400">
                  Tip: Make sure the MFG and EXP labels are clearly visible and the image is not blurry.
                </p>

              </div>

              <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
                <div className="flex gap-3">
                  <AlertCircle
                    className="shrink-0 text-blue-600"
                    size={20}
                  />

                  <div>
                    <h4 className="text-sm font-bold text-blue-900">
                      Date verification matters
                    </h4>

                    <p className="mt-1 text-xs leading-5 text-blue-800">
                      ExpiryGuard extracts date candidates for you to verify. Unclear dates will not be silently assigned.
                    </p>
                  </div>
                </div>
              </div>

            </section>

            <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm lg:col-span-3 md:p-8">

              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                  <Package size={22} />
                </div>

                <div>
                  <h3 className="font-extrabold">Product information</h3>
                  <p className="text-xs text-slate-400">
                    Enter the details printed on the product or maintained by your store.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                <div className="sm:col-span-2">
                  <label className={labelClass}>Product name *</label>
                  <input
                    required
                    name="productName"
                    value={form.productName}
                    onChange={update}
                    placeholder="e.g. Aashirvaad Atta"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Category *</label>
                  <select
                    required
                    name="category"
                    value={form.category}
                    onChange={update}
                    className={inputClass}
                  >
                    <option value="">Select category</option>
                    <option>Groceries</option>
                    <option>Dairy</option>
                    <option>Packaged Food</option>
                    <option>Beverages</option>
                    <option>Personal Care</option>
                    <option>Household Essentials</option>
                    <option>Snacks</option>
                    <option>Other Grocery</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Batch ID</label>
                  <input
                    name="batchId"
                    value={form.batchId}
                    onChange={update}
                    placeholder="e.g. AT102"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Quantity *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    name="quantity"
                    value={form.quantity}
                    onChange={update}
                    placeholder="Available units"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Minimum stock alert *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    name="minStock"
                    value={form.minStock}
                    onChange={update}
                    placeholder="e.g. 10"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Purchase price (₹) *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    name="purchasePrice"
                    value={form.purchasePrice}
                    onChange={update}
                    placeholder="0.00"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Selling price (₹) *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    name="sellingPrice"
                    value={form.sellingPrice}
                    onChange={update}
                    placeholder="0.00"
                    className={inputClass}
                  />
                </div>

              </div>

              <div className="mb-5 mt-8 flex items-center gap-3 border-t border-slate-100 pt-6">

                <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                  <CalendarDays size={22} />
                </div>

                <div>
                  <h3 className="font-extrabold">
                    Manufacturing & expiry dates
                  </h3>
                  <p className="text-xs text-slate-400">
                    Automatically extracted dates can be edited and verified.
                  </p>
                </div>

              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                <div>
                  <label className={labelClass}>
                    Manufacturing date (MFG) *
                  </label>

                  <input
                    required
                    type="date"
                    name="manufacturingDate"
                    value={form.manufacturingDate}
                    onChange={update}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Expiry date (EXP) *
                  </label>

                  <input
                    required
                    type="date"
                    name="expiryDate"
                    value={form.expiryDate}
                    onChange={update}
                    className={inputClass}
                  />
                </div>

              </div>

              {ocrCandidates.length > 0 && (
                <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">

                  <h4 className="mb-2 font-bold text-amber-900">
                    Extracted date candidates
                  </h4>

                  <p className="mb-4 text-xs leading-5 text-amber-800">
                    Verify the dates against the package. You can manually assign any candidate below.
                  </p>

                  <div className="space-y-3">

                    {ocrCandidates.map((candidate, index) => (
                      <div
                        key={`${candidate.normalized_date}-${index}`}
                        className="rounded-xl border border-amber-100 bg-white p-3"
                      >

                        <div className="flex flex-wrap items-center justify-between gap-2">

                          <div>
                            <p className="text-sm font-bold text-slate-800">
                              {candidate.raw_date}
                            </p>

                            <p className="text-xs text-slate-500">
                              {candidate.normalized_date}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              Suggested field: {candidate.suggested_field.replaceAll('_', ' ')}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">

                            <button
                              type="button"
                              onClick={() => applyCandidate(
                                'manufacturingDate',
                                candidate.normalized_date
                              )}
                              className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                            >
                              Use as MFG
                            </button>

                            <button
                              type="button"
                              onClick={() => applyCandidate(
                                'expiryDate',
                                candidate.normalized_date
                              )}
                              className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              Use as EXP
                            </button>

                          </div>

                        </div>

                        {candidate.nearby_text && (
                          <p className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-400">
                            OCR text: {candidate.nearby_text}
                          </p>
                        )}

                      </div>
                    ))}

                  </div>

                </div>
              )}

              {ocrMessage && (
                <div className={`mt-5 flex gap-2 rounded-xl border p-4 text-sm ${
                  saveSuccess
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-emerald-100 bg-emerald-50 text-emerald-800'
                }`}>
                  {saveSuccess
                    ? <CheckCircle2 size={18} className="shrink-0" />
                    : <AlertCircle size={18} className="shrink-0" />
                  }
                  <p>{ocrMessage}</p>
                </div>
              )}

              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">

                <Link
                  to="/dashboard"
                  className="rounded-xl border border-slate-200 px-6 py-3 text-center text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#174b35] px-7 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-[#103b29] disabled:opacity-60"
                >
                  {saving ? 'Saving product...' : 'Save product details'}
                </button>

              </div>

              {saveSuccess && (
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="mt-4 w-full rounded-xl border border-emerald-200 bg-emerald-50 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  Go to Dashboard
                </button>
              )}

            </section>

          </form>

        </motion.div>

      </main>

    </div>
  )
}

export default AddProduct
