
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Lock, Eye, EyeOff, CheckCircle } from 'lucide-react'
import { useAuth } from '../context/useAuth'

function ResetPassword() {
  const { updatePassword } = useAuth()
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const handleUpdatePassword = async (event) => {
    event.preventDefault()

    setError('')
    setMessage('')

    if (password.length < 6) {
      setError('Password must contain at least 6 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    const { error } = await updatePassword(password)

    setLoading(false)

    if (error) {
      setError(error.message)
      return
    }

    setMessage('Your password has been updated successfully!')

    setTimeout(() => {
      navigate('/login')
    }, 2000)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] px-4 py-10 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#131722] p-8 shadow-2xl sm:p-10">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-600">
            <Lock size={28} />
          </div>

          <h1 className="text-3xl font-bold">
            Reset Password
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Create a new password for your account.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
            <CheckCircle size={18} />
            {message}
          </div>
        )}

        <form onSubmit={handleUpdatePassword} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              New Password
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0B0F19] px-4">
              <Lock size={18} className="text-gray-400" />

              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                required
                className="w-full bg-transparent py-4 text-sm outline-none"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-gray-400 hover:text-white"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Confirm New Password
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0B0F19] px-4">
              <Lock size={18} className="text-gray-400" />

              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                required
                className="w-full bg-transparent py-4 text-sm outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !!message}
            className="w-full rounded-xl bg-purple-600 py-4 font-semibold transition hover:bg-purple-500 disabled:opacity-50"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>

        </form>

        <Link
          to="/login"
          className="mt-8 block text-center text-sm text-purple-400 hover:text-purple-300"
        >
          Back to Login
        </Link>

      </div>
    </div>
  )
}

export default ResetPassword
