
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowLeft, Send, Loader2 } from 'lucide-react'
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

function ForgotPassword() {
  const { resetPassword } = useAuth()

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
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

  const handleReset = async (event) => {
    event.preventDefault()

    setError('')
    setMessage('')
    setLoading(true)

    try {
      const { error } = await resetPassword(email.trim())

      if (error) {
        setError(error.message)
        return
      }

      setMessage(
        'Password reset instructions have been sent to your email.',
      )
    } catch {
      setError('Unable to send reset instructions. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const posterRows = [
    posters.slice(0, 10),
    posters.slice(10, 20),
    posters.slice(20, 30),
  ]

  return (
    <div className="forgot-page">
      <style>{`
        .forgot-page,
        .forgot-page * {
          box-sizing: border-box;
        }

        .forgot-page {
          --forgot-background: #08090d;
          --forgot-card: rgba(13, 15, 23, 0.96);
          --forgot-card-border: rgba(255,255,255,0.12);
          --forgot-heading: #ffffff;
          --forgot-text: #d5d6de;
          --forgot-muted: #999eae;
          --forgot-placeholder: #777d8e;
          --forgot-input: #191c27;
          --forgot-input-border: #303442;
          --forgot-icon: #858b9d;
          --forgot-link: #ff626b;
          --forgot-divider: #777d8e;
          --forgot-error-bg: rgba(229,9,20,0.1);
          --forgot-error-border: rgba(229,9,20,0.3);
          --forgot-error-text: #ff858b;
          --forgot-success-bg: rgba(34,197,94,0.1);
          --forgot-success-border: rgba(34,197,94,0.25);
          --forgot-success-text: #4ade80;

          min-height: 100vh;
          width: 100%;
          background: var(--forgot-background);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          padding: 30px 16px;
          font-family: Inter, system-ui, sans-serif;
          color: var(--forgot-heading);
          transition: background 0.25s ease;
        }

        html[data-theme="light"] .forgot-page {
          --forgot-background: #eef0f5;
          --forgot-card: rgba(255,255,255,0.97);
          --forgot-card-border: rgba(31,41,55,0.12);
          --forgot-heading: #171923;
          --forgot-text: #374151;
          --forgot-muted: #667085;
          --forgot-placeholder: #9ca3af;
          --forgot-input: #f8fafc;
          --forgot-input-border: #d9dee8;
          --forgot-icon: #737d90;
          --forgot-link: #d71927;
          --forgot-divider: #9299a8;
          --forgot-error-bg: #fff1f2;
          --forgot-error-border: #fecdd3;
          --forgot-error-text: #be123c;
          --forgot-success-bg: #ecfdf3;
          --forgot-success-border: #bbf7d0;
          --forgot-success-text: #15803d;
        }

        html[data-theme="red"] .forgot-page {
          --forgot-background: #10070b;
          --forgot-card: rgba(30,10,19,0.97);
          --forgot-card-border: rgba(239,68,68,0.22);
          --forgot-heading: #ffffff;
          --forgot-text: #f3dce2;
          --forgot-muted: #c49ca8;
          --forgot-placeholder: #a77e8b;
          --forgot-input: #260e19;
          --forgot-input-border: #542034;
          --forgot-icon: #c38b9e;
          --forgot-link: #ff7885;
          --forgot-divider: #b78a99;
          --forgot-error-bg: rgba(229,9,20,0.15);
          --forgot-error-border: rgba(255,80,100,0.35);
          --forgot-error-text: #ff9ca5;
          --forgot-success-bg: rgba(34,197,94,0.1);
          --forgot-success-border: rgba(74,222,128,0.25);
          --forgot-success-text: #86efac;
        }

        .forgot-poster-background {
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

        .forgot-poster-row {
          display: flex;
          width: max-content;
          gap: 18px;
          animation: forgot-move-left 100s linear infinite;
        }

        .forgot-poster-row:nth-child(2) {
          animation: forgot-move-right 110s linear infinite;
        }

        .forgot-poster-row:nth-child(3) {
          animation: forgot-move-left 120s linear infinite;
        }

        .forgot-poster-row img {
          width: 145px;
          height: 210px;
          object-fit: cover;
          border-radius: 10px;
          background: #191b24;
          flex-shrink: 0;
          box-shadow: 0 8px 25px rgba(0,0,0,0.5);
        }

        @keyframes forgot-move-left {
          from { transform: translateX(0); }
          to { transform: translateX(-35%); }
        }

        @keyframes forgot-move-right {
          from { transform: translateX(-35%); }
          to { transform: translateX(0); }
        }

        .forgot-background-overlay {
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

        html[data-theme="light"] .forgot-background-overlay {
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

        html[data-theme="red"] .forgot-background-overlay {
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

        .forgot-card {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 430px;
          padding: 42px 38px;
          background: var(--forgot-card);
          border: 1px solid var(--forgot-card-border);
          border-radius: 18px;
          box-shadow: 0 25px 80px rgba(0,0,0,0.35);
          backdrop-filter: blur(20px);
          transition:
            background 0.25s ease,
            border-color 0.25s ease;
        }

        .forgot-logo {
          text-align: center;
          margin-bottom: 32px;
        }

        .forgot-logo h1 {
          color: var(--forgot-heading);
          font-size: 30px;
          font-weight: 800;
          letter-spacing: -1.5px;
          margin: 0;
        }

        .forgot-logo h1 span {
          color: #e50914;
        }

        .forgot-logo p {
          color: var(--forgot-muted);
          font-size: 13px;
          margin-top: 9px;
        }

        .forgot-title {
          color: var(--forgot-heading);
          font-size: 23px;
          font-weight: 700;
          margin: 0 0 7px;
        }

        .forgot-description {
          color: var(--forgot-muted);
          font-size: 13px;
          line-height: 1.6;
          margin: 0 0 27px;
        }

        .forgot-field {
          margin-bottom: 20px;
        }

        .forgot-field label {
          display: block;
          margin-bottom: 9px;
          color: var(--forgot-text);
          font-size: 12px;
          font-weight: 600;
        }

        .forgot-input-wrapper {
          height: 47px;
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 0 13px;
          background: var(--forgot-input);
          border: 1px solid var(--forgot-input-border);
          border-radius: 8px;
          transition: 0.2s;
        }

        .forgot-input-wrapper:focus-within {
          border-color: #e50914;
          box-shadow: 0 0 0 3px rgba(229,9,20,0.12);
        }

        .forgot-input-wrapper > svg {
          color: var(--forgot-icon);
          flex-shrink: 0;
        }

        .forgot-input-wrapper input {
          width: 100%;
          min-width: 0;
          border: none;
          outline: none;
          background: transparent;
          color: var(--forgot-heading);
          font-size: 13px;
        }

        .forgot-input-wrapper input::placeholder {
          color: var(--forgot-placeholder);
          opacity: 1;
        }

        .forgot-submit {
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

        .forgot-submit:hover:not(:disabled) {
          background: #c90711;
          transform: translateY(-1px);
        }

        .forgot-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
          transform: none;
        }

        .forgot-error,
        .forgot-success {
          padding: 11px;
          border-radius: 7px;
          font-size: 12px;
          line-height: 1.5;
          margin-bottom: 17px;
          overflow-wrap: anywhere;
        }

        .forgot-error {
          background: var(--forgot-error-bg);
          border: 1px solid var(--forgot-error-border);
          color: var(--forgot-error-text);
        }

        .forgot-success {
          background: var(--forgot-success-bg);
          border: 1px solid var(--forgot-success-border);
          color: var(--forgot-success-text);
        }

        .forgot-back {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          margin-top: 25px;
          color: var(--forgot-link);
          font-size: 12px;
          font-weight: 600;
          text-decoration: none;
          transition: opacity 0.2s;
        }

        .forgot-back:hover {
          opacity: 0.75;
        }

        .forgot-page button:focus-visible,
        .forgot-page a:focus-visible,
        .forgot-page input:focus-visible {
          outline: 2px solid #e50914;
          outline-offset: 3px;
        }

        @media (max-width: 480px) {
          .forgot-card {
            padding: 34px 24px;
          }

          .forgot-poster-background {
            opacity: 0.45;
          }

          .forgot-poster-row img {
            width: 110px;
            height: 165px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .forgot-poster-row {
            animation: none;
          }

          .forgot-page *,
          .forgot-page *::before,
          .forgot-page *::after {
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <div className="forgot-poster-background">
        {posterRows.map((row, rowIndex) => (
          <div className="forgot-poster-row" key={rowIndex}>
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

      <div className="forgot-background-overlay" />

      <div className="forgot-card">
        <div className="forgot-logo">
          <h1>
            ANIME<span>TRACK</span>
          </h1>
          <p>Your anime journey starts here.</p>
        </div>

        <h2 className="forgot-title">Forgot your password?</h2>

        <p className="forgot-description">
          Don't worry! Enter your email address and we'll send you a link
          to reset your password.
        </p>

        {error && (
          <div className="forgot-error" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="forgot-success" role="status">
            {message}
          </div>
        )}

        <form onSubmit={handleReset}>
          <div className="forgot-field">
            <label htmlFor="forgot-email">Email address</label>

            <div className="forgot-input-wrapper">
              <Mail size={17} />

              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your registered email"
                required
                autoComplete="email"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="forgot-submit"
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
                Sending...
              </>
            ) : (
              <>
                <Send
                  size={15}
                  style={{
                    display: 'inline',
                    verticalAlign: 'middle',
                    marginRight: 8,
                  }}
                />
                Send Reset Link
              </>
            )}
          </button>
        </form>

        <Link to="/login" className="forgot-back">
          <ArrowLeft size={15} />
          Back to Login
        </Link>
      </div>
    </div>
  )
}

export default ForgotPassword
