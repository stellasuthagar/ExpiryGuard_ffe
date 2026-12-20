import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Leaf, Mail, Lock, ArrowRight } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

function Login() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email.trim(),
          password
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Login failed. Please check your credentials.'
        )
      }

      if (!data.access_token) {
        throw new Error('Login succeeded, but no authentication token was returned.')
      }

      localStorage.setItem('expiryguard_token', data.access_token)
      localStorage.setItem(
        'expiryguard_seller',
        JSON.stringify(data.seller)
      )

      navigate('/dashboard')

    } catch (err) {
      setError(
        err.message || 'Unable to connect to the backend. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f8f3] flex items-center justify-center p-5">
      <motion.div
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 md:p-11"
      >

        <Link to="/" className="flex items-center gap-3">
          <div className="bg-[#174b35] text-white p-3 rounded-xl">
            <Leaf size={25} />
          </div>
          <div>
            <h1 className="font-extrabold text-xl text-[#173c2c]">
              ExpiryGuard
            </h1>
            <p className="text-xs text-gray-500">
              SMART GROCERY MANAGEMENT
            </p>
          </div>
        </Link>

        <h2 className="text-3xl font-extrabold mt-10 text-[#173c2c]">
          Welcome back!
        </h2>

        <p className="text-gray-500 text-sm mt-2">
          Login to access your store inventory.
        </p>

        <form onSubmit={submit} className="mt-8 space-y-5">

          <div>
            <label className="text-sm font-semibold text-gray-700">
              Email address
            </label>

            <div className="relative mt-2">
              <Mail
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />

              <input
                required
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-gray-200 rounded-xl py-3 pl-10 pr-4 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700">
              Password
            </label>

            <div className="relative mt-2">
              <Lock
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />

              <input
                required
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full border border-gray-200 rounded-xl py-3 pl-10 pr-4 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#174b35] hover:bg-[#103b29] disabled:opacity-60 disabled:cursor-not-allowed text-white py-3.5 rounded-xl font-semibold transition"
          >
            {loading ? 'Logging in...' : 'Login to your store'}
            {!loading && (
              <ArrowRight className="inline ml-2" size={18} />
            )}
          </button>

        </form>

        <p className="text-center text-sm text-gray-500 mt-7">
          New to ExpiryGuard?{' '}
          <Link to="/signup" className="text-emerald-700 font-bold">
            Create account
          </Link>
        </p>

        <p className="text-center text-xs text-gray-400 mt-8">
          Your inventory is private to your seller account.
        </p>

      </motion.div>
    </div>
  )
}

export default Login
