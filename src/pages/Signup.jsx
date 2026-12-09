
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Loader2,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'

const ANILIST_QUERY = `
  query {
    Page(page: 1, perPage: 30) {
      media(
        type: ANIME
        sort: TRENDING_DESC
        isAdult: false
      ) {
        id
        title {
          userPreferred
        }
        coverImage {
          extraLarge
          large
        }
      }
    }
  }
`

async function fetchAnimePosters() {
  try {
    const response = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query: ANILIST_QUERY }),
    })

    if (!response.ok) throw new Error('AniList request failed')

    const result = await response.json()

    const posters =
      result?.data?.Page?.media
        ?.map((anime) => ({
          id: anime.id,
          title: anime.title?.userPreferred || 'Anime',
          image:
            anime.coverImage?.extraLarge ||
            anime.coverImage?.large,
        }))
        .filter((anime) => anime.image) || []

    if (posters.length > 0) return posters
  } catch (error) {
    console.error('AniList poster error:', error)
  }

  try {
    const response = await fetch(
      'https://api.jikan.moe/v4/top/anime?limit=25',
    )

    if (!response.ok) throw new Error('Jikan request failed')

    const result = await response.json()

    return (
      result?.data
        ?.map((anime) => ({
          id: anime.mal_id,
          title: anime.title,
          image:
            anime.images?.webp?.large_image_url ||
            anime.images?.jpg?.large_image_url,
        }))
        .filter((anime) => anime.image) || []
    )
  } catch (error) {
    console.error('Jikan poster error:', error)
    return []
  }
}

function Signup() {
  const { signUp, signInWithGoogle } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [posters, setPosters] = useState([])

  useEffect(() => {
    let active = true

    async function loadPosters() {
      const anime = await fetchAnimePosters()

      if (active) setPosters(anime)
    }

    loadPosters()

    return () => {
      active = false
    }
  }, [])

  const handleSignup = async (event) => {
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
      const { data, error } = await signUp(
        email.trim(),
        password,
        name.trim(),
      )

      if (error) {
        setError(error.message)
        return
      }

      if (data?.session) {
        navigate('/')
      } else {
        setMessage(
          'Account created! Please check your email to confirm your account.',
        )
      }
    } catch {
      setError('Unable to create your account. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignup = async () => {
    setError('')
    setMessage('')
    setGoogleLoading(true)

    try {
      const { error } = await signInWithGoogle()

      if (error) {
        setError(error.message)
        setGoogleLoading(false)
      }
    } catch {
      setError('Google signup failed. Please try again.')
      setGoogleLoading(false)
    }
  }

  const posterRows = [
    posters.slice(0, 10),
    posters.slice(10, 20),
    posters.slice(20, 30),
  ]

  return (
    <div className="signup-page">
      <style>{`
        .signup-page,
        .signup-page * {
          box-sizing: border-box;
        }

        .signup-page {
          --signup-background: #08090d;
          --signup-card: rgba(13, 15, 23, 0.96);
          --signup-card-border: rgba(255,255,255,0.12);
          --signup-heading: #ffffff;
          --signup-text: #d5d6de;
          --signup-muted: #999eae;
          --signup-placeholder: #777d8e;
          --signup-input: #191c27;
          --signup-input-border: #303442;
          --signup-icon: #858b9d;
          --signup-link: #ff626b;
          --signup-divider: #777d8e;
          --signup-google: #191c27;
          --signup-google-hover: #242836;
          --signup-google-border: #353947;
          --signup-error-bg: rgba(229,9,20,0.1);
          --signup-error-border: rgba(229,9,20,0.3);
          --signup-error-text: #ff858b;
          --signup-success-bg: rgba(34,197,94,0.1);
          --signup-success-border: rgba(34,197,94,0.25);
          --signup-success-text: #4ade80;

          min-height: 100vh;
          width: 100%;
          background: var(--signup-background);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          padding: 30px 16px;
          font-family: Inter, system-ui, sans-serif;
          color: var(--signup-heading);
          transition: background 0.25s ease;
        }

        html[data-theme="light"] .signup-page {
          --signup-background: #eef0f5;
          --signup-card: rgba(255,255,255,0.97);
          --signup-card-border: rgba(31,41,55,0.12);
          --signup-heading: #171923;
          --signup-text: #374151;
          --signup-muted: #667085;
          --signup-placeholder: #9ca3af;
          --signup-input: #f8fafc;
          --signup-input-border: #d9dee8;
          --signup-icon: #737d90;
          --signup-link: #d71927;
          --signup-divider: #9299a8;
          --signup-google: #f8fafc;
          --signup-google-hover: #eef1f6;
          --signup-google-border: #d9dee8;
          --signup-error-bg: #fff1f2;
          --signup-error-border: #fecdd3;
          --signup-error-text: #be123c;
          --signup-success-bg: #ecfdf3;
          --signup-success-border: #bbf7d0;
          --signup-success-text: #15803d;
        }

        html[data-theme="red"] .signup-page {
          --signup-background: #10070b;
          --signup-card: rgba(30,10,19,0.97);
          --signup-card-border: rgba(239,68,68,0.22);
          --signup-heading: #ffffff;
          --signup-text: #f3dce2;
          --signup-muted: #c49ca8;
          --signup-placeholder: #a77e8b;
          --signup-input: #260e19;
          --signup-input-border: #542034;
          --signup-icon: #c38b9e;
          --signup-link: #ff7885;
          --signup-divider: #b78a99;
          --signup-google: #260e19;
          --signup-google-hover: #351323;
          --signup-google-border: #542034;
          --signup-error-bg: rgba(229,9,20,0.15);
          --signup-error-border: rgba(255,80,100,0.35);
          --signup-error-text: #ff9ca5;
          --signup-success-bg: rgba(34,197,94,0.1);
          --signup-success-border: rgba(74,222,128,0.25);
          --signup-success-text: #86efac;
        }

        .signup-poster-background {
          position: absolute;
          inset: -100px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 22px;
          transform: rotate(-8deg) scale(1.15);
          opacity: 0.72;
          pointer-events: none;
        }

        .signup-poster-row {
          display: flex;
          width: max-content;
          gap: 18px;
          animation: signup-move-left 100s linear infinite;
        }

        .signup-poster-row:nth-child(2) {
          animation: signup-move-right 110s linear infinite;
        }

        .signup-poster-row:nth-child(3) {
          animation: signup-move-left 120s linear infinite;
        }

        .signup-poster-row img {
          width: 145px;
          height: 210px;
          object-fit: cover;
          border-radius: 10px;
          background: #191b24;
          flex-shrink: 0;
          box-shadow: 0 8px 25px rgba(0,0,0,0.5);
        }

        @keyframes signup-move-left {
          from { transform: translateX(0); }
          to { transform: translateX(-35%); }
        }

        @keyframes signup-move-right {
          from { transform: translateX(-35%); }
          to { transform: translateX(0); }
        }

        .signup-background-overlay {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(
              90deg,
              rgba(5,6,10,0.82),
              rgba(5,6,10,0.56),
              rgba(5,6,10,0.82)
            ),
            linear-gradient(
              0deg,
              #08090d 0%,
              rgba(8,9,13,0.3) 50%,
              #08090d 100%
            );
          pointer-events: none;
          transition: background 0.25s ease;
        }

        html[data-theme="light"] .signup-background-overlay {
          background:
            linear-gradient(
              90deg,
              rgba(238,240,245,0.84),
              rgba(238,240,245,0.58),
              rgba(238,240,245,0.84)
            ),
            linear-gradient(
              0deg,
              #eef0f5 0%,
              rgba(238,240,245,0.35) 50%,
              #eef0f5 100%
            );
        }

        html[data-theme="red"] .signup-background-overlay {
          background:
            linear-gradient(
              90deg,
              rgba(16,7,11,0.88),
              rgba(35,7,17,0.62),
              rgba(16,7,11,0.88)
            ),
            linear-gradient(
              0deg,
              #10070b 0%,
              rgba(16,7,11,0.3) 50%,
              #10070b 100%
            );
        }

        .signup-card {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 430px;
          padding: 34px 38px;
          background: var(--signup-card);
          border: 1px solid var(--signup-card-border);
          border-radius: 18px;
          box-shadow: 0 25px 80px rgba(0,0,0,0.35);
          backdrop-filter: blur(20px);
          transition:
            background 0.25s ease,
            border-color 0.25s ease;
        }

        .signup-logo {
          text-align: center;
          margin-bottom: 28px;
        }

        .signup-logo h1 {
          color: var(--signup-heading);
          font-size: 30px;
          font-weight: 800;
          letter-spacing: -1.5px;
          margin: 0;
        }

        .signup-logo h1 span {
          color: #e50914;
        }

        .signup-logo p {
          color: var(--signup-muted);
          font-size: 13px;
          margin-top: 9px;
        }

        .signup-heading {
          color: var(--signup-heading);
          font-size: 23px;
          font-weight: 700;
          margin: 0 0 7px;
        }

        .signup-subheading {
          color: var(--signup-muted);
          font-size: 13px;
          margin: 0 0 25px;
          line-height: 1.6;
        }

        .signup-field {
          margin-bottom: 17px;
        }

        .signup-field label {
          display: block;
          color: var(--signup-text);
          font-size: 12px;
          font-weight: 600;
          margin-bottom: 9px;
        }

        .signup-input-wrapper {
          height: 47px;
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 0 13px;
          background: var(--signup-input);
          border: 1px solid var(--signup-input-border);
          border-radius: 8px;
          transition: 0.2s;
        }

        .signup-input-wrapper:focus-within {
          border-color: #e50914;
          box-shadow: 0 0 0 3px rgba(229,9,20,0.12);
        }

        .signup-input-wrapper > svg {
          color: var(--signup-icon);
          flex-shrink: 0;
        }

        .signup-input-wrapper input {
          width: 100%;
          min-width: 0;
          border: none;
          outline: none;
          background: transparent;
          color: var(--signup-heading);
          font-size: 13px;
        }

        .signup-input-wrapper input::placeholder {
          color: var(--signup-placeholder);
          opacity: 1;
        }

        .signup-password-toggle {
          border: none;
          background: transparent;
          color: var(--signup-icon);
          cursor: pointer;
          display: flex;
          align-items: center;
          padding: 4px;
          flex-shrink: 0;
        }

        .signup-password-toggle:hover {
          color: var(--signup-heading);
        }

        .signup-options {
          display: flex;
          justify-content: flex-end;
          margin: -3px 0 20px;
        }

        .signup-options span {
          color: var(--signup-muted);
          font-size: 11px;
        }

        .signup-submit {
          width: 100%;
          height: 45px;
          border: none;
          border-radius: 8px;
          background: #e50914;
          color: #ffffff;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: 0.2s;
        }

        .signup-submit:hover:not(:disabled) {
          background: #c90711;
          transform: translateY(-1px);
        }

        .signup-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
          transform: none;
        }

        .signup-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          color: var(--signup-divider);
          font-size: 11px;
          margin: 23px 0;
        }

        .signup-divider::before,
        .signup-divider::after {
          content: '';
          height: 1px;
          flex: 1;
          background: var(--signup-input-border);
        }

        .signup-google {
          width: 100%;
          height: 44px;
          border-radius: 8px;
          border: 1px solid var(--signup-google-border);
          background: var(--signup-google);
          color: var(--signup-heading);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          transition: 0.2s;
        }

        .signup-google:hover {
          background: var(--signup-google-hover);
        }

        .signup-google:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .signup-error,
        .signup-success {
          border-radius: 7px;
          padding: 11px;
          font-size: 12px;
          margin-bottom: 17px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .signup-error {
          background: var(--signup-error-bg);
          border: 1px solid var(--signup-error-border);
          color: var(--signup-error-text);
        }

        .signup-success {
          background: var(--signup-success-bg);
          border: 1px solid var(--signup-success-border);
          color: var(--signup-success-text);
        }

        .signup-footer {
          color: var(--signup-muted);
          font-size: 12px;
          text-align: center;
          margin-top: 25px;
          line-height: 1.6;
        }

        .signup-footer a {
          color: var(--signup-link);
          font-size: 12px;
          text-decoration: none;
          font-weight: 600;
        }

        .signup-footer a:hover {
          text-decoration: underline;
        }

        .signup-page button:focus-visible,
        .signup-page a:focus-visible,
        .signup-page input:focus-visible {
          outline: 2px solid #e50914;
          outline-offset: 3px;
        }

        @media (max-width: 480px) {
          .signup-card {
            padding: 30px 24px;
          }

          .signup-poster-background {
            opacity: 0.45;
          }

          .signup-poster-row img {
            width: 110px;
            height: 165px;
          }
        }

        @media (max-height: 760px) {
          .signup-page {
            align-items: flex-start;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .signup-poster-row {
            animation: none;
          }

          .signup-page *,
          .signup-page *::before,
          .signup-page *::after {
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <div className="signup-poster-background">
        {posterRows.map((row, rowIndex) => (
          <div className="signup-poster-row" key={rowIndex}>
            {[...row, ...row, ...row].map((anime, index) => (
              <img
                key={`${rowIndex}-${anime.id}-${index}`}
                src={anime.image}
                alt={anime.title}
                loading="eager"
                onError={(event) => {
                  event.currentTarget.style.visibility = 'hidden'
                }}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="signup-background-overlay" />

      <div className="signup-card">
        <div className="signup-logo">
          <h1>
            ANIME<span>TRACK</span>
          </h1>
          <p>Your anime journey starts here.</p>
        </div>

        <h2 className="signup-heading">Create your account</h2>
        <p className="signup-subheading">
          Join AnimeTrack and start tracking your anime journey.
        </p>

        {error && (
          <div className="signup-error" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="signup-success" role="status">
            {message}
          </div>
        )}

        <form onSubmit={handleSignup}>
          <div className="signup-field">
            <label htmlFor="signup-name">Full name</label>
            <div className="signup-input-wrapper">
              <User size={17} />
              <input
                id="signup-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter your name"
                required
                maxLength={40}
                autoComplete="name"
              />
            </div>
          </div>

          <div className="signup-field">
            <label htmlFor="signup-email">Email address</label>
            <div className="signup-input-wrapper">
              <Mail size={17} />
              <input
                id="signup-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email"
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className="signup-field">
            <label htmlFor="signup-password">Password</label>
            <div className="signup-input-wrapper">
              <Lock size={17} />
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Create a password"
                required
                minLength={6}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="signup-password-toggle"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff size={17} />
                ) : (
                  <Eye size={17} />
                )}
              </button>
            </div>
          </div>

          <div className="signup-field">
            <label htmlFor="signup-confirm-password">
              Confirm password
            </label>
            <div className="signup-input-wrapper">
              <Lock size={17} />
              <input
                id="signup-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                placeholder="Confirm your password"
                required
                autoComplete="new-password"
              />
              <button
                type="button"
                className="signup-password-toggle"
                onClick={() =>
                  setShowConfirmPassword((value) => !value)
                }
                aria-label={
                  showConfirmPassword
                    ? 'Hide confirmation'
                    : 'Show confirmation'
                }
              >
                {showConfirmPassword ? (
                  <EyeOff size={17} />
                ) : (
                  <Eye size={17} />
                )}
              </button>
            </div>
          </div>

          <div className="signup-options">
            <span>Use at least 6 characters for your password.</span>
          </div>

          <button
            type="submit"
            className="signup-submit"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2
                  size={16}
                  style={{
                    display: 'inline',
                    verticalAlign: 'middle',
                    marginRight: 8,
                  }}
                  className="animate-spin"
                />
                Creating account...
              </>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <div className="signup-divider">OR CONTINUE WITH</div>

        <button
          type="button"
          className="signup-google"
          onClick={handleGoogleSignup}
          disabled={googleLoading}
        >
          {googleLoading ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.28 5.65c4.25-3.92 7.49-9.72 7.49-17.3z"
              />
              <path
                fill="#FBBC05"
                d="M10.54 28.59A14.4 14.4 0 0 1 9.5 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.98-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.28-5.65c-2.02 1.35-4.6 2.15-8.62 2.15-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 43.62 14.62 48 24 48z"
              />
            </svg>
          )}
          Continue with Google
        </button>

        <p className="signup-footer">
          Already have an account? <Link to="/login">Sign In</Link>
        </p>
      </div>
    </div>
  )
}

export default Signup
