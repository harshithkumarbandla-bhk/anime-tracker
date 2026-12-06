
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowLeft, Send } from 'lucide-react'
import { useAuth } from '../context/useAuth'

function ForgotPassword() {
  const { resetPassword } = useAuth()

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const handleReset = async (event) => {
    event.preventDefault()

    setError('')
    setMessage('')
    setLoading(true)

    const { error } = await resetPassword(email)

    setLoading(false)

    if (error) {
      setError(error.message)
      return
    }

    setMessage(
      'Password reset instructions have been sent to your email.'
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] px-4 py-10 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#131722] p-8 shadow-2xl sm:p-10">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-600">
            <Mail size={28} />
          </div>

          <h1 className="text-3xl font-bold">
            Forgot Password?
          </h1>

          <p className="mt-3 text-sm text-gray-400">
            Enter your email address and we'll send you a password reset link.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
            {message}
          </div>
        )}

        <form onSubmit={handleReset} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Email Address
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0B0F19] px-4">
              <Mail size={18} className="text-gray-400" />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your registered email"
                required
                className="w-full bg-transparent py-4 text-sm outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 py-4 font-semibold transition hover:bg-purple-500 disabled:opacity-50"
          >
            <Send size={18} />
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>

        </form>

        <Link
          to="/login"
          className="mt-8 flex items-center justify-center gap-2 text-sm text-purple-400 hover:text-purple-300"
        >
          <ArrowLeft size={16} />
          Back to Login
        </Link>

      </div>
    </div>
  )
}

export default ForgotPassword
