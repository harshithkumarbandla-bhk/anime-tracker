
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  Heart,
  Loader2,
  Tv,
  Search,
  Star,
  X,
  ArrowRight,
  Sparkles,
  Film,
  Play,
  RefreshCw,
} from 'lucide-react'

import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

function SkeletonBlock({ className = '' }) {
  return <div className={`favourites-skeleton-block ${className}`} />
}

function FavouritesSkeleton() {
  return (
    <div className="favourites-skeleton space-y-5 pb-10 sm:space-y-7">
      <div className="favourites-skeleton-surface relative overflow-hidden rounded-2xl border p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="w-full space-y-3">
            <SkeletonBlock className="h-3 w-40" />
            <SkeletonBlock className="h-9 w-64 max-w-full sm:h-11 sm:w-80" />
            <SkeletonBlock className="h-3 w-full max-w-md" />
            <SkeletonBlock className="h-3 w-3/4 max-w-sm" />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="favourites-skeleton-surface rounded-xl border p-4 sm:min-w-32"
              >
                <SkeletonBlock className="h-7 w-16" />
                <SkeletonBlock className="mt-3 h-3 w-24" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className={`favourites-skeleton-surface rounded-xl border p-3 sm:p-4 ${
              item === 3 ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="mt-4 h-7 w-20" />
            <SkeletonBlock className="mt-3 h-3 w-28" />
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <SkeletonBlock className="h-12 w-full rounded-xl" />
        <SkeletonBlock className="h-12 w-full rounded-xl sm:w-44" />
      </div>

      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-5 w-40" />
        <SkeletonBlock className="h-4 w-24" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {Array.from({ length: 12 }, (_, index) => (
          <div
            key={index}
            className="favourites-skeleton-surface overflow-hidden rounded-xl border"
          >
            <SkeletonBlock className="aspect-3/4 w-full rounded-none" />

            <div className="space-y-3 p-2.5 sm:p-3">
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-3 w-2/3" />
              <SkeletonBlock className="h-2 w-full rounded-full" />
              <SkeletonBlock className="h-9 w-full rounded-lg" />
            </div>
          </div>
        ))}
      </div>

      <style>{`
        .favourites-skeleton {
          --fav-sk-base: #171923;
          --fav-sk-highlight: #292d3a;
          --fav-sk-border: rgba(255,255,255,.08);
          --fav-sk-surface: #0d0f17;
        }

        .favourites-skeleton-surface {
          background: var(--fav-sk-surface);
          border-color: var(--fav-sk-border);
        }

        .favourites-skeleton-block {
          position: relative;
          overflow: hidden;
          border-radius: 7px;
          background: var(--fav-sk-base);
        }

        .favourites-skeleton-block::after {
          position: absolute;
          inset: 0;
          content: "";
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent,
            var(--fav-sk-highlight),
            transparent
          );
          animation: favouritesShimmer 1.5s infinite;
        }

        @keyframes favouritesShimmer {
          100% {
            transform: translateX(100%);
          }
        }

        html[data-theme="light"] .favourites-skeleton {
          --fav-sk-base: #e8ebf1;
          --fav-sk-highlight: #f8fafc;
          --fav-sk-border: rgba(15,23,42,.09);
          --fav-sk-surface: #ffffff;
        }

        html[data-theme="red"] .favourites-skeleton {
          --fav-sk-base: #321116;
          --fav-sk-highlight: #572027;
          --fav-sk-border: rgba(248,70,80,.16);
          --fav-sk-surface: #190b10;
        }

        @media (prefers-reduced-motion: reduce) {
          .favourites-skeleton-block::after {
            animation: none;
          }
        }
      `}</style>
    </div>
  )
}

function Favourites() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [animeList, setAnimeList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('recent')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let active = true

    async function fetchFavourites() {
      if (!user?.id) {
        if (active) {
          setAnimeList([])
          setError('')
          setLoading(false)
        }
        return
      }

      setLoading(true)
      setError('')
      setMessage('')

      try {
        const { data, error: fetchError } = await supabase
          .from('anime')
          .select('*')
          .eq('user_id', user.id)
          .eq('is_watchlist', false)
          .eq('is_favourite', true)
          .order('created_at', { ascending: false })

        if (!active) return

        if (fetchError) {
          console.error('Favourites Error:', fetchError)
          setError('Unable to load your favourites. Please try again.')
          setAnimeList([])
        } else {
          setAnimeList(data || [])
        }
      } catch (fetchError) {
        if (!active) return

        console.error('Unexpected Favourites Error:', fetchError)
        setError('Something went wrong while loading your favourites.')
        setAnimeList([])
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchFavourites()

    return () => {
      active = false
    }
  }, [user?.id, retryCount])

  async function removeFavourite(anime) {
    if (!user?.id || updatingId) return

    setUpdatingId(anime.id)
    setError('')
    setMessage('')

    try {
      const { error: updateError } = await supabase
        .from('anime')
        .update({ is_favourite: false })
        .eq('id', anime.id)
        .eq('user_id', user.id)
        .eq('is_watchlist', false)

      if (updateError) {
        console.error('Remove Favourite Error:', updateError)
        setError('Unable to remove anime from favourites.')
        return
      }

      setAnimeList((current) =>
        current.filter((item) => item.id !== anime.id),
      )

      setMessage(`${anime.title} removed from favourites.`)
    } catch (updateError) {
      console.error('Unexpected Remove Favourite Error:', updateError)
      setError('Something went wrong while removing this favourite.')
    } finally {
      setUpdatingId(null)
    }
  }

  const ratedAnime = animeList.filter(
    (anime) => Number(anime.rating) > 0,
  )

  const averageRating = ratedAnime.length
    ? (
        ratedAnime.reduce(
          (total, anime) => total + Number(anime.rating),
          0,
        ) / ratedAnime.length
      ).toFixed(1)
    : '—'

  const totalEpisodes = animeList.reduce(
    (total, anime) => total + (Number(anime.episodes_watched) || 0),
    0,
  )

  const completedAnime = animeList.filter(
    (anime) => anime.status === 'Completed',
  ).length

  const filteredAnime = useMemo(() => {
    return animeList
      .filter((anime) =>
        anime.title?.toLowerCase().includes(search.toLowerCase()),
      )
      .sort((a, b) => {
        if (sortBy === 'rating') {
          return Number(b.rating || 0) - Number(a.rating || 0)
        }

        if (sortBy === 'progress') {
          const progressA = a.total_episodes
            ? (Number(a.episodes_watched) || 0) / Number(a.total_episodes)
            : 0

          const progressB = b.total_episodes
            ? (Number(b.episodes_watched) || 0) / Number(b.total_episodes)
            : 0

          return progressB - progressA
        }

        return new Date(b.created_at || 0) - new Date(a.created_at || 0)
      })
  }, [animeList, search, sortBy])

  if (loading) {
    return (
      <div className="favourites-page min-w-0 min-h-full">
        <FavouritesSkeleton />
      </div>
    )
  }

  return (
    <div className="favourites-page min-w-0 space-y-5 pb-10 sm:space-y-7">
      <style>{`
        .favourites-page {
          --fav-bg: #0d0f17;
          --fav-bg-secondary: #171923;
          --fav-card: #11141e;
          --fav-heading: #f8fafc;
          --fav-text: #cbd5e1;
          --fav-muted: #94a3b8;
          --fav-border: rgba(255,255,255,.1);
          --fav-input: #0d0f17;
          --fav-accent: #ef4444;
          --fav-accent-soft: rgba(239,68,68,.1);
          --fav-button-bg: rgba(255,255,255,.05);
          --fav-button-text: #cbd5e1;
          color: var(--fav-heading);
          min-width: 0;
        }

        html[data-theme="light"] .favourites-page {
          --fav-bg: #ffffff;
          --fav-bg-secondary: #f1f5f9;
          --fav-card: #ffffff;
          --fav-heading: #172033;
          --fav-text: #334155;
          --fav-muted: #64748b;
          --fav-border: rgba(15,23,42,.11);
          --fav-input: #ffffff;
          --fav-accent: #dc2626;
          --fav-accent-soft: rgba(220,38,38,.08);
          --fav-button-bg: #f1f5f9;
          --fav-button-text: #334155;
        }

        html[data-theme="red"] .favourites-page {
          --fav-bg: #190b10;
          --fav-bg-secondary: #260e15;
          --fav-card: #1e0a13;
          --fav-heading: #fff1f2;
          --fav-text: #fecdd3;
          --fav-muted: #c49ca8;
          --fav-border: rgba(248,70,80,.18);
          --fav-input: #190b10;
          --fav-accent: #fb7185;
          --fav-accent-soft: rgba(248,70,80,.12);
          --fav-button-bg: rgba(127,29,29,.2);
          --fav-button-text: #fecdd3;
        }

        .favourites-page .fav-panel {
          background: var(--fav-bg);
          border-color: var(--fav-border);
        }

        .favourites-page .fav-card {
          background: var(--fav-card);
          border-color: var(--fav-border);
        }

        .favourites-page .fav-secondary {
          background: var(--fav-bg-secondary);
        }

        .favourites-page .fav-heading {
          color: var(--fav-heading);
        }

        .favourites-page .fav-text {
          color: var(--fav-text);
        }

        .favourites-page .fav-muted {
          color: var(--fav-muted);
        }

        .favourites-page .fav-input {
          background: var(--fav-input);
          color: var(--fav-heading);
          border-color: var(--fav-border);
        }

        .favourites-page .fav-input::placeholder {
          color: var(--fav-muted);
          opacity: 1;
        }

        .favourites-page .fav-input option {
          background: var(--fav-card);
          color: var(--fav-heading);
        }

        .favourites-page .favourite-type-label {
          background: rgba(0,0,0,.72);
          color: #f8fafc;
          border-color: rgba(255,255,255,.15);
        }

        .favourites-page .remove-favourite-button {
          background: rgba(0,0,0,.72);
          color: #fb7185;
          border-color: rgba(255,255,255,.2);
        }

        .favourites-page .remove-favourite-button:hover:not(:disabled) {
          background: #dc2626;
          color: #ffffff;
        }

        html[data-theme="light"] .favourites-page .remove-favourite-button {
          background: rgba(220,38,38,.09);
          color: #dc2626;
          border-color: rgba(220,38,38,.25);
        }

        html[data-theme="red"] .favourites-page .remove-favourite-button {
          background: rgba(153,27,27,.45);
          color: #fda4af;
          border-color: rgba(248,113,113,.3);
        }

        .favourites-page .favourite-details-button {
          background: var(--fav-button-bg);
          color: var(--fav-button-text);
          border-color: var(--fav-border);
        }

        .favourites-page .favourite-details-button:hover {
          background: var(--fav-accent-soft);
          color: var(--fav-accent);
          border-color: var(--fav-accent);
        }

        .favourites-page .favourites-primary-button {
          background: linear-gradient(135deg, #dc2626, #b91c1c);
          color: #ffffff;
        }

        .favourites-page .favourites-primary-button:hover {
          background: linear-gradient(135deg, #ef4444, #dc2626);
        }

        .favourites-page .fav-status {
          background: var(--fav-accent-soft);
          color: var(--fav-accent);
          border-color: var(--fav-border);
        }

        .favourites-page .fav-alert-error {
          background: rgba(239,68,68,.1);
          border-color: rgba(239,68,68,.25);
          color: #f87171;
        }

        .favourites-page .fav-alert-success {
          background: rgba(34,197,94,.1);
          border-color: rgba(34,197,94,.25);
          color: #4ade80;
        }

        html[data-theme="light"] .favourites-page .fav-alert-error {
          background: #fff1f2;
          border-color: #fecdd3;
          color: #be123c;
        }

        html[data-theme="light"] .favourites-page .fav-alert-success {
          background: #ecfdf3;
          border-color: #bbf7d0;
          color: #15803d;
        }

        html[data-theme="red"] .favourites-page .fav-alert-error {
          background: rgba(127,29,29,.25);
          border-color: rgba(248,113,113,.3);
          color: #fda4af;
        }

        html[data-theme="red"] .favourites-page .fav-alert-success {
          background: rgba(20,83,45,.2);
          border-color: rgba(74,222,128,.25);
          color: #86efac;
        }

        .favourites-page button:focus-visible,
        .favourites-page input:focus-visible,
        .favourites-page select:focus-visible {
          outline: 2px solid #ef4444;
          outline-offset: 3px;
        }

        @media (prefers-reduced-motion: reduce) {
          .favourites-page *,
          .favourites-page *::before,
          .favourites-page *::after {
            transition-duration: .01ms !important;
            animation-duration: .01ms !important;
          }
        }
      `}</style>

      {/* Header */}
      <div className="fav-panel relative overflow-hidden rounded-2xl border p-4 sm:p-6 lg:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-red-600/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-red-900/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2 text-red-400">
              <Heart size={17} className="fill-current" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] sm:text-xs sm:tracking-[0.25em]">
                Your Personal Collection
              </span>
            </div>

            <h1 className="fav-heading text-2xl font-black tracking-tight sm:text-4xl">
              My <span className="text-red-500">Favourites</span>
            </h1>

            <p className="fav-muted mt-2 max-w-md text-xs leading-5 sm:text-sm">
              Your most-loved anime, all in one place. Your collection,
              your memories, your favourites.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
            <div className="fav-card rounded-xl border px-3 py-3 backdrop-blur sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <Heart size={15} className="fill-red-500 text-red-500" />
                <span className="fav-heading text-xl font-black sm:text-2xl">
                  {animeList.length}
                </span>
              </div>
              <p className="fav-muted mt-1 text-[10px] sm:text-xs">
                Favourites
              </p>
            </div>

            <div className="fav-card rounded-xl border px-3 py-3 backdrop-blur sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <Star size={15} className="fill-yellow-400 text-yellow-400" />
                <span className="fav-heading text-xl font-black sm:text-2xl">
                  {averageRating}
                </span>
              </div>
              <p className="fav-muted mt-1 text-[10px] sm:text-xs">
                Avg. Rating
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="fav-panel min-w-0 rounded-xl border p-3 sm:p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="fav-muted text-[10px] sm:text-xs">
              Episodes Watched
            </span>
            <Tv size={16} className="shrink-0 text-red-400" />
          </div>
          <p className="fav-heading mt-3 text-xl font-bold sm:text-2xl">
            {totalEpisodes.toLocaleString()}
          </p>
          <p className="fav-muted mt-1 text-[10px] sm:text-xs">
            Across your favourites
          </p>
        </div>

        <div className="fav-panel min-w-0 rounded-xl border p-3 sm:p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="fav-muted text-[10px] sm:text-xs">
              Completed
            </span>
            <Film size={16} className="shrink-0 text-red-400" />
          </div>
          <p className="fav-heading mt-3 text-xl font-bold sm:text-2xl">
            {completedAnime}
          </p>
          <p className="fav-muted mt-1 text-[10px] sm:text-xs">
            Finished favourites
          </p>
        </div>

        <div className="fav-panel col-span-2 min-w-0 rounded-xl border p-3 sm:col-span-1 sm:p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="fav-muted text-[10px] sm:text-xs">
              Rated Anime
            </span>
            <Star size={16} className="shrink-0 text-yellow-400" />
          </div>
          <p className="fav-heading mt-3 text-xl font-bold sm:text-2xl">
            {ratedAnime.length}
          </p>
          <p className="fav-muted mt-1 text-[10px] sm:text-xs">
            Anime with your personal rating
          </p>
        </div>
      </div>

      {/* Notifications */}
      {message && (
        <div className="fav-alert-success flex items-start justify-between gap-3 rounded-xl border p-3 text-xs sm:text-sm">
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage('')}
            aria-label="Dismiss message"
            className="shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="fav-alert-error flex flex-col justify-between gap-3 rounded-xl border p-3 text-xs sm:flex-row sm:items-center sm:text-sm">
          <span>{error}</span>
          <div className="flex items-center gap-3">
            {animeList.length === 0 && (
              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-current/20 px-3 py-2 font-semibold transition hover:bg-black/5"
              >
                <RefreshCw size={13} />
                Retry
              </button>
            )}
            <button
              type="button"
              onClick={() => setError('')}
              aria-label="Dismiss error"
              className="shrink-0"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Search and Sorting */}
      {animeList.length > 0 && (
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
          <div className="fav-input flex min-w-0 flex-1 items-center gap-3 rounded-xl border px-3 transition focus-within:border-red-500/50 sm:px-4">
            <Search size={18} className="fav-muted shrink-0" />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search your favourite anime..."
              className="fav-input min-w-0 w-full border-0 bg-transparent py-3.5 text-sm outline-none"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="fav-muted shrink-0 transition hover:text-red-500"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="fav-input w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-red-500/50 sm:w-auto"
          >
            <option value="recent">Recently Added</option>
            <option value="rating">Highest Rated</option>
            <option value="progress">Most Progress</option>
          </select>
        </div>
      )}

      {/* Content */}
      {error && animeList.length === 0 ? (
        <div className="fav-panel rounded-2xl border px-4 py-14 text-center sm:px-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
            <RefreshCw size={27} className="text-red-500" />
          </div>

          <h2 className="fav-heading mt-5 text-lg font-bold">
            Couldn't Load Favourites
          </h2>

          <p className="fav-muted mx-auto mt-2 max-w-sm text-sm leading-6">
            Your favourites couldn't be loaded. Please check your connection
            and try again.
          </p>

          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="favourites-primary-button mt-6 inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold"
          >
            <RefreshCw size={15} />
            Try Again
          </button>
        </div>
      ) : animeList.length === 0 ? (
        <div className="fav-panel rounded-2xl border px-4 py-16 text-center sm:px-6 sm:py-20">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
            <Heart size={34} className="text-red-500" />
          </div>

          <h2 className="fav-heading mt-6 text-xl font-bold">
            No Favourites Yet
          </h2>

          <p className="fav-muted mx-auto mt-2 max-w-sm text-xs leading-6 sm:text-sm">
            Your favourite anime will appear here. Visit your collection
            and tap the heart button on any anime you love.
          </p>

          <button
            type="button"
            onClick={() => navigate('/collection')}
            className="favourites-primary-button mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold shadow-lg shadow-red-950/30 transition sm:w-auto sm:px-6"
          >
            <Heart size={16} />
            Explore My Collection
            <ArrowRight size={15} />
          </button>
        </div>
      ) : filteredAnime.length === 0 ? (
        <div className="fav-panel rounded-2xl border p-8 text-center sm:p-12">
          <Search size={30} className="fav-muted mx-auto" />
          <p className="fav-text mt-4 text-sm">
            No favourites match your search.
          </p>
          <button
            type="button"
            onClick={() => setSearch('')}
            className="mt-3 text-sm font-semibold text-red-500 hover:text-red-400"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles size={17} className="text-red-400" />
              <h2 className="fav-heading text-sm font-bold">
                Your Favourite Anime
              </h2>
            </div>

            <span className="fav-muted text-[10px] sm:text-xs">
              Showing {filteredAnime.length} of {animeList.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filteredAnime.map((anime) => {
              const watched = Number(anime.episodes_watched) || 0
              const total = Number(anime.total_episodes) || 0

              const progress = total > 0
                ? Math.min(100, (watched / total) * 100)
                : 0

              return (
                <div
                  key={anime.id}
                  className="fav-card group min-w-0 overflow-hidden rounded-xl border transition duration-300 hover:border-red-500/50 hover:shadow-xl hover:shadow-red-950/20 sm:hover:-translate-y-1"
                >
                  <div className="fav-secondary relative aspect-3/4 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                      className="h-full w-full"
                      title={`View ${anime.title}`}
                    >
                      {anime.image_url ? (
                        <img
                          src={anime.image_url}
                          alt={anime.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Tv size={30} className="fav-muted" />
                        </div>
                      )}
                    </button>

                    <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/90 via-black/5 to-black/20" />

                    <span className="favourite-type-label absolute bottom-2 left-2 max-w-[75%] truncate rounded-md border px-2 py-1 text-[9px] font-semibold backdrop-blur sm:bottom-3 sm:left-3 sm:text-[10px]">
                      {anime.anime_type || 'Anime'}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeFavourite(anime)}
                      disabled={updatingId !== null}
                      title="Remove from favourites"
                      aria-label={`Remove ${anime.title} from favourites`}
                      className="remove-favourite-button absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur transition disabled:cursor-not-allowed disabled:opacity-50 sm:right-3 sm:top-3 sm:h-9 sm:w-9"
                    >
                      {updatingId === anime.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Heart size={15} className="fill-current" />
                      )}
                    </button>

                    {Number(anime.rating) > 0 && (
                      <div className="absolute left-2 top-2 flex items-center gap-1 rounded-md border border-white/10 bg-black/70 px-1.5 py-1 text-[10px] font-bold text-yellow-400 backdrop-blur sm:left-3 sm:top-3 sm:px-2 sm:text-xs">
                        <Star size={10} className="fill-current" />
                        {anime.rating}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 p-2.5 sm:space-y-3 sm:p-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                      className="fav-heading line-clamp-2 min-h-10 w-full wrap-break-words text-left text-xs font-bold transition hover:text-red-500 sm:text-sm"
                    >
                      {anime.title}
                    </button>

                    <div className="flex min-w-0 items-center justify-between gap-1">
                      <span className="fav-status max-w-[65%] truncate rounded-md border px-1.5 py-1 text-[9px] font-semibold sm:px-2 sm:text-[10px]">
                        {anime.status || 'Planning'}
                      </span>

                      <span className="fav-muted shrink-0 text-[9px] sm:text-[10px]">
                        {total || '?'} EP
                      </span>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-1 text-[9px] sm:text-[10px]">
                        <span className="fav-muted flex items-center gap-1">
                          <Play size={9} />
                          Progress
                        </span>
                        <span className="fav-text font-semibold">
                          {watched}/{total || '?'}
                        </span>
                      </div>

                      <div className="h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-red-600 to-red-400 transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                      className="favourite-details-button flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border py-2.5 text-[10px] font-semibold transition sm:gap-2 sm:text-xs"
                    >
                      View Details
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

export default Favourites
