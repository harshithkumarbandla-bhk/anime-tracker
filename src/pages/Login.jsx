
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Mail, Lock } from 'lucide-react'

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
  // First try AniList
  try {
    const response = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query: ANILIST_QUERY }),
    })

    if (!response.ok) {
      throw new Error('AniList request failed')
    }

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

    if (posters.length > 0) {
      return posters
    }
  } catch (error) {
    console.error('AniList poster error:', error)
  }

  // Fallback to Jikan
  try {
    const response = await fetch(
      'https://api.jikan.moe/v4/top/anime?limit=25'
    )

    if (!response.ok) {
      throw new Error('Jikan request failed')
    }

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

function Login() {
  const navigate = useNavigate()
  const { signIn, signInWithGoogle } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [posters, setPosters] = useState([])

  useEffect(() => {
    let active = true

    async function loadPosters() {
      const anime = await fetchAnimePosters()

      if (active) {
        setPosters(anime)
      }
    }

    loadPosters()

    return () => {
      active = false
    }
  }, [])

  const handleLogin = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { error } = await signIn(email, password)

      if (error) {
        setError(error.message)
      } else {
        navigate('/')
      }
    } catch {
      setError('Unable to login. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setError('')
    setGoogleLoading(true)

    try {
      const { error } = await signInWithGoogle()

      if (error) {
        setError(error.message)
        setGoogleLoading(false)
      }
    } catch {
      setError('Google login failed. Please try again.')
      setGoogleLoading(false)
    }
  }

  const posterRows = [
    posters.slice(0, 10),
    posters.slice(10, 20),
    posters.slice(20, 30),
  ]

  return (
    <div className="login-page">
      <style>{`
        * {
          box-sizing: border-box;
        }

        .login-page {
          min-height: 100vh;
          width: 100%;
          background: #08090d;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          padding: 30px 16px;
          font-family: Inter, system-ui, sans-serif;
        }

        .poster-background {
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

        .poster-row {
          display: flex;
          width: max-content;
          gap: 18px;
          animation: move-left 100s linear infinite;
        }

        .poster-row:nth-child(2) {
          animation: move-right 110s linear infinite;
        }

        .poster-row:nth-child(3) {
          animation: move-left 120s linear infinite;
        }

        .poster-row img {
          width: 145px;
          height: 210px;
          object-fit: cover;
          border-radius: 10px;
          background: #191b24;
          flex-shrink: 0;
          box-shadow: 0 8px 25px rgba(0,0,0,0.5);
        }

        @keyframes move-left {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-35%);
          }
        }

        @keyframes move-right {
          from {
            transform: translateX(-35%);
          }
          to {
            transform: translateX(0);
          }
        }

        .background-overlay {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(90deg, rgba(5,6,10,0.82), rgba(5,6,10,0.56), rgba(5,6,10,0.82)),
            linear-gradient(0deg, #08090d 0%, rgba(8,9,13,0.3) 50%, #08090d 100%);
          pointer-events: none;
        }

        .login-card {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 430px;
          padding: 42px 38px;
          background: rgba(13, 15, 23, 0.94);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 18px;
          box-shadow: 0 25px 80px rgba(0,0,0,0.65);
          backdrop-filter: blur(20px);
        }

        .login-logo {
          text-align: center;
          margin-bottom: 32px;
        }

        .login-logo h1 {
          color: white;
          font-size: 30px;
          font-weight: 800;
          letter-spacing: -1.5px;
          margin: 0;
        }

        .login-logo h1 span {
          color: #e50914;
        }

        .login-logo p {
          color: #999eae;
          font-size: 13px;
          margin-top: 9px;
        }

        .login-heading {
          color: white;
          font-size: 23px;
          font-weight: 700;
          margin-bottom: 7px;
        }

        .login-subheading {
          color: #999eae;
          font-size: 13px;
          margin-bottom: 27px;
        }

        .login-field {
          margin-bottom: 19px;
        }

        .login-field label {
          display: block;
          color: #d5d6de;
          font-size: 12px;
          font-weight: 600;
          margin-bottom: 9px;
        }

        .login-input-wrapper {
          height: 47px;
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 0 13px;
          background: #191c27;
          border: 1px solid #303442;
          border-radius: 8px;
          transition: 0.2s;
        }

        .login-input-wrapper:focus-within {
          border-color: #e50914;
          box-shadow: 0 0 0 3px rgba(229,9,20,0.12);
        }

        .login-input-wrapper svg {
          color: #858b9d;
          flex-shrink: 0;
        }

        .login-input-wrapper input {
          width: 100%;
          border: none;
          outline: none;
          background: transparent;
          color: white;
          font-size: 13px;
        }

        .login-input-wrapper input::placeholder {
          color: #777d8e;
        }

        .password-toggle {
          border: none;
          background: transparent;
          color: #858b9d;
          cursor: pointer;
          display: flex;
          padding: 4px;
        }

        .login-options {
          display: flex;
          justify-content: flex-end;
          margin: -4px 0 22px;
        }

        .login-options a,
        .login-footer a {
          color: #ff4b55;
          font-size: 12px;
          text-decoration: none;
        }

        .login-options a:hover,
        .login-footer a:hover {
          text-decoration: underline;
        }

        .login-submit {
          width: 100%;
          height: 45px;
          border: none;
          border-radius: 8px;
          background: #e50914;
          color: white;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: 0.2s;
        }

        .login-submit:hover {
          background: #c90711;
          transform: translateY(-1px);
        }

        .login-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
          transform: none;
        }

        .login-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #777d8e;
          font-size: 11px;
          margin: 23px 0;
        }

        .login-divider::before,
        .login-divider::after {
          content: '';
          height: 1px;
          flex: 1;
          background: #303442;
        }

        .google-button {
          width: 100%;
          height: 44px;
          border-radius: 8px;
          border: 1px solid #353947;
          background: #191c27;
          color: white;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          transition: 0.2s;
        }

        .google-button:hover {
          background: #242836;
        }

        .google-button:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .login-error {
          background: rgba(229,9,20,0.1);
          border: 1px solid rgba(229,9,20,0.3);
          color: #ff858b;
          border-radius: 7px;
          padding: 11px;
          font-size: 12px;
          margin-bottom: 17px;
        }

        .login-footer {
          color: #999eae;
          font-size: 12px;
          text-align: center;
          margin-top: 25px;
        }

        @media (max-width: 480px) {
          .login-card {
            padding: 34px 24px;
          }

          .poster-background {
            opacity: 0.45;
          }

          .poster-row img {
            width: 110px;
            height: 165px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .poster-row {
            animation: none;
          }
        }
      `}</style>

      {/* Moving anime posters */}
      <div className="poster-background">
        {posterRows.map((row, rowIndex) => (
          <div className="poster-row" key={rowIndex}>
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

      <div className="background-overlay" />

      {/* Login panel */}
      <div className="login-card">
        <div className="login-logo">
          <h1>
            ANIME<span>TRACK</span>
          </h1>
          <p>Your anime journey starts here.</p>
        </div>

        <h2 className="login-heading">Welcome back</h2>
        <p className="login-subheading">
          Sign in to continue your anime journey.
        </p>

        {error && <div className="login-error">{error}</div>}

        <form onSubmit={handleLogin}>
          <div className="login-field">
            <label htmlFor="email">Email address</label>
            <div className="login-input-wrapper">
              <Mail size={17} />
              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className="login-field">
            <label htmlFor="password">Password</label>
            <div className="login-input-wrapper">
              <Lock size={17} />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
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

          <div className="login-options">
            <Link to="/forgot-password">Forgot password?</Link>
          </div>

          <button
            type="submit"
            className="login-submit"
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
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="login-divider">OR CONTINUE WITH</div>

        <button
          type="button"
          className="google-button"
          onClick={handleGoogleLogin}
          disabled={googleLoading}
        >
          {googleLoading ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <svg width="17" height="17" viewBox="0 0 48 48">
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

        <p className="login-footer">
          Don't have an account? <Link to="/signup">Create account</Link>
        </p>
      </div>
    </div>
  )
}

export default Login
