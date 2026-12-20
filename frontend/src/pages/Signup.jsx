
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Leaf, Store, User, Mail, Lock, ArrowRight } from 'lucide-react'

function Signup() {
  const [form, setForm] = useState({
    storeName: '',
    sellerName: '',
    email: '',
    password: '',
    confirmPassword: ''
  })

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const submit = (e) => {
    e.preventDefault()

    if (form.password !== form.confirmPassword) {
      alert('Passwords do not match.')
      return
    }

    alert('Registration interface ready. Backend authentication will be connected next.')
  }

  return (
    <div className="min-h-screen bg-[#f4f8f3] flex items-center justify-center p-5">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-xl overflow-hidden grid md:grid-cols-2">

        <div className="hidden md:flex bg-[#174b35] text-white p-12 flex-col justify-between">
          <div>
            <Leaf size={38} />
            <h1 className="text-3xl font-extrabold mt-8">Welcome to smarter inventory management.</h1>
            <p className="text-emerald-100 mt-5 leading-7">
              Keep track of your grocery products, monitor expiry dates and reduce inventory wastage.
            </p>
          </div>
          <div className="bg-white/10 rounded-2xl p-6">
            <p className="text-lg font-semibold">Your store. Your inventory.</p>
            <p className="text-sm text-emerald-100 mt-2">A separate, private workspace for every seller.</p>
          </div>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="p-7 md:p-12">
          <Link to="/" className="text-sm text-emerald-700 font-semibold">← Back to home</Link>

          <h2 className="text-3xl font-extrabold mt-7 text-[#173c2c]">Create your account</h2>
          <p className="text-sm text-gray-500 mt-2">Register your grocery store to get started.</p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            {[
              { name: 'storeName', label: 'Store name', placeholder: 'Enter your grocery store name', icon: Store },
              { name: 'sellerName', label: 'Seller name', placeholder: 'Your full name', icon: User },
              { name: 'email', label: 'Email address', placeholder: 'you@example.com', icon: Mail }
            ].map(field => {
              const Icon = field.icon
              return (
                <div key={field.name}>
                  <label className="text-sm font-semibold text-gray-700">{field.label}</label>
                  <div className="relative mt-2">
                    <Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18}/>
                    <input required name={field.name} value={form[field.name]}
                      onChange={update} placeholder={field.placeholder}
                      className="w-full border border-gray-200 rounded-xl py-3 pl-10 pr-4 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"/>
                  </div>
                </div>
              )
            })}

            {[
              { name: 'password', label: 'Password' },
              { name: 'confirmPassword', label: 'Confirm password' }
            ].map(field => (
              <div key={field.name}>
                <label className="text-sm font-semibold text-gray-700">{field.label}</label>
                <div className="relative mt-2">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18}/>
                  <input required type="password" name={field.name}
                    value={form[field.name]} onChange={update}
                    placeholder="Enter password" minLength={8}
                    className="w-full border border-gray-200 rounded-xl py-3 pl-10 pr-4 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"/>
                </div>
              </div>
            ))}

            <button type="submit" className="w-full bg-[#174b35] hover:bg-[#103b29] text-white py-3.5 rounded-xl font-semibold transition">
              Create seller account <ArrowRight className="inline ml-2" size={18}/>
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            Already registered? <Link to="/login" className="text-emerald-700 font-bold">Login</Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}

export default Signup
