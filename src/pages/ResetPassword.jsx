
import { useEffect, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  Loader2,
  ArrowLeft,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'

function ResetPassword() {
  const { updatePassword } = useAuth()
  const navigate = useNavigate()
  const redirectTimer = useRef(null)

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    return () => {
      if (redirectTimer.current) {
        clearTimeout(redirectTimer.current)
      }
    }
  }, [])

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

    try {
      const { error } = await updatePassword(password)

      if (error) {
        setError(error.message)
        return
      }

      setMessage('Your password has been updated successfully!')

      redirectTimer.current = setTimeout(() => {
        navigate('/login')
      }, 2000)
    } catch {
      setError('Unable to update your password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="reset-page">
      <style>{`
        .reset-page,
        .reset-page * {
          box-sizing: border-box;
        }

        .reset-page {
          --reset-background: #08090d;
          --reset-card: #131722;
          --reset-border: rgba(255,255,255,0.1);
          --reset-heading: #ffffff;
          --reset-text: #d5d6de;
          --reset-muted: #999eae;
          --reset-placeholder: #777d8e;
          --reset-input: #0b0f19;
          --reset-input-border: #303442;
          --reset-icon: #858b9d;
          --reset-link: #ff626b;
          --reset-error-bg: rgba(229,9,20,0.1);
          --reset-error-border: rgba(229,9,20,0.3);
          --reset-error-text: #ff858b;
          --reset-success-bg: rgba(34,197,94,0.1);
          --reset-success-border: rgba(34,197,94,0.25);
          --reset-success-text: #4ade80;

          min-height: 100vh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 16px;
          background: var(--reset-background);
          color: var(--reset-heading);
          font-family: Inter, system-ui, sans-serif;
          transition: background 0.25s ease, color 0.25s ease;
        }

        html[data-theme="light"] .reset-page {
          --reset-background: #eef0f5;
          --reset-card: #ffffff;
          --reset-border: rgba(31,41,55,0.12);
          --reset-heading: #171923;
          --reset-text: #374151;
          --reset-muted: #667085;
          --reset-placeholder: #9ca3af;
          --reset-input: #f8fafc;
          --reset-input-border: #d9dee8;
          --reset-icon: #737d90;
          --reset-link: #d71927;
          --reset-error-bg: #fff1f2;
          --reset-error-border: #fecdd3;
          --reset-error-text: #be123c;
          --reset-success-bg: #ecfdf3;
          --reset-success-border: #bbf7d0;
          --reset-success-text: #15803d;
        }

        html[data-theme="red"] .reset-page {
          --reset-background: #10070b;
          --reset-card: #1e0a13;
          --reset-border: rgba(239,68,68,0.22);
          --reset-heading: #ffffff;
          --reset-text: #f3dce2;
          --reset-muted: #c49ca8;
          --reset-placeholder: #a77e8b;
          --reset-input: #260e19;
          --reset-input-border: #542034;
          --reset-icon: #c38b9e;
          --reset-link: #ff7885;
          --reset-error-bg: rgba(229,9,20,0.15);
          --reset-error-border: rgba(255,80,100,0.35);
          --reset-error-text: #ff9ca5;
          --reset-success-bg: rgba(34,197,94,0.1);
          --reset-success-border: rgba(74,222,128,0.25);
          --reset-success-text: #86efac;
        }

        .reset-card {
          width: 100%;
          max-width: 460px;
          padding: 40px 38px;
          background: var(--reset-card);
          border: 1px solid var(--reset-border);
          border-radius: 22px;
          box-shadow: 0 25px 80px rgba(0,0,0,0.3);
          transition: background 0.25s ease, border-color 0.25s ease;
        }

        .reset-logo {
          width: 58px;
          height: 58px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 20px;
          border-radius: 17px;
          background: #e50914;
          color: #ffffff;
          box-shadow: 0 8px 25px rgba(229,9,20,0.25);
        }

        .reset-title {
          color: var(--reset-heading);
          font-size: 27px;
          font-weight: 800;
          letter-spacing: -0.8px;
          text-align: center;
          margin: 0;
        }

        .reset-description {
          color: var(--reset-muted);
          font-size: 13px;
          line-height: 1.7;
          text-align: center;
          margin: 12px 0 29px;
        }

        .reset-field {
          margin-bottom: 20px;
        }

        .reset-field label {
          display: block;
          margin-bottom: 9px;
          color: var(--reset-text);
          font-size: 13px;
          font-weight: 600;
        }

        .reset-input-wrapper {
          min-height: 51px;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0 15px;
          background: var(--reset-input);
          border: 1px solid var(--reset-input-border);
          border-radius: 10px;
          transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
        }

        .reset-input-wrapper:focus-within {
          border-color: #e50914;
          box-shadow: 0 0 0 3px rgba(229,9,20,0.12);
        }

        .reset-input-wrapper > svg {
          flex-shrink: 0;
          color: var(--reset-icon);
        }

        .reset-input-wrapper input {
          width: 100%;
          min-width: 0;
          border: none;
          outline: none;
          background: transparent;
          color: var(--reset-heading);
          font-size: 13px;
          padding: 15px 0;
        }

        .reset-input-wrapper input::placeholder {
          color: var(--reset-placeholder);
          opacity: 1;
        }

        .reset-password-toggle {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          padding: 5px;
          border: none;
          background: transparent;
          color: var(--reset-icon);
          cursor: pointer;
        }

        .reset-password-toggle:hover {
          color: var(--reset-heading);
        }

        .reset-submit {
          width: 100%;
          min-height: 50px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          margin-top: 5px;
          border: none;
          border-radius: 10px;
          background: #e50914;
          color: #ffffff;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.2s, transform 0.2s;
        }

        .reset-submit:hover:not(:disabled) {
          background: #c90711;
          transform: translateY(-1px);
        }

        .reset-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .reset-error,
        .reset-success {
          padding: 12px 14px;
          border-radius: 9px;
          font-size: 12px;
          line-height: 1.6;
          margin-bottom: 20px;
          overflow-wrap: anywhere;
        }

        .reset-error {
          background: var(--reset-error-bg);
          border: 1px solid var(--reset-error-border);
          color: var(--reset-error-text);
        }

        .reset-success {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          background: var(--reset-success-bg);
          border: 1px solid var(--reset-success-border);
          color: var(--reset-success-text);
        }

        .reset-success svg {
          flex-shrink: 0;
          margin-top: 1px;
        }

        .reset-back {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          margin-top: 28px;
          color: var(--reset-link);
          font-size: 13px;
          font-weight: 600;
          text-decoration: none;
          transition: opacity 0.2s;
        }

        .reset-back:hover {
          opacity: 0.75;
        }

        .reset-page button:focus-visible,
        .reset-page a:focus-visible,
        .reset-page input:focus-visible {
          outline: 2px solid #e50914;
          outline-offset: 3px;
        }

        @media (max-width: 480px) {
          .reset-card {
            padding: 32px 24px;
            border-radius: 18px;
          }

          .reset-title {
            font-size: 25px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .reset-page *,
          .reset-page *::before,
          .reset-page *::after {
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <div className="reset-card">
        <div className="reset-logo">
          <Lock size={27} />
        </div>

        <h1 className="reset-title">Reset Password</h1>

        <p className="reset-description">
          Create a new password for your account.
        </p>

        {error && (
          <div className="reset-error" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="reset-success" role="status">
            <CheckCircle size={18} />
            <span>{message} Redirecting to login...</span>
          </div>
        )}

        <form onSubmit={handleUpdatePassword}>
          <div className="reset-field">
            <label htmlFor="reset-password">New Password</label>

            <div className="reset-input-wrapper">
              <Lock size={18} />

              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter new password"
                required
                minLength={6}
                autoComplete="new-password"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="reset-password-toggle"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="reset-field">
            <label htmlFor="reset-confirm-password">
              Confirm New Password
            </label>

            <div className="reset-input-wrapper">
              <Lock size={18} />

              <input
                id="reset-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm new password"
                required
                minLength={6}
                autoComplete="new-password"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !!message}
            className="reset-submit"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Updating...
              </>
            ) : (
              'Update Password'
            )}
          </button>
        </form>

        <Link to="/login" className="reset-back">
          <ArrowLeft size={16} />
          Back to Login
        </Link>
      </div>
    </div>
  )
}

export default ResetPassword
