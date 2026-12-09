
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  History,
  Tv,
  Play,
  ArrowRight,
  Search,
  Clock,
  Flame,
  Film,
  X,
  Sparkles,
  RefreshCw,
} from 'lucide-react'

import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

function SkeletonBlock({ className = '' }) {
  return <div className={`watching-skeleton-block ${className}`} />
}

function WatchingHistorySkeleton() {
  return (
    <div className="watching-history-skeleton space-y-5 pb-10 sm:space-y-7 sm:pb-12">
      <div className="watching-skeleton-surface relative overflow-hidden rounded-2xl border p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="w-full space-y-3">
            <SkeletonBlock className="h-3 w-36" />
            <SkeletonBlock className="h-9 w-64 max-w-full sm:h-11 sm:w-80" />
            <SkeletonBlock className="h-3 w-full max-w-md" />
            <SkeletonBlock className="h-3 w-3/4 max-w-sm" />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="watching-skeleton-surface rounded-xl border p-4 sm:min-w-32"
              >
                <SkeletonBlock className="h-7 w-16" />
                <SkeletonBlock className="mt-3 h-3 w-24" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="watching-skeleton-surface rounded-xl border p-3 sm:p-4"
          >
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="mt-4 h-7 w-20" />
            <SkeletonBlock className="mt-3 h-2 w-full" />
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <SkeletonBlock className="h-12 w-full rounded-xl" />
        <SkeletonBlock className="h-12 w-full rounded-xl sm:w-44" />
      </div>

      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-5 w-36" />
        <SkeletonBlock className="h-4 w-16" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {Array.from({ length: 12 }, (_, index) => (
          <div
            key={index}
            className="watching-skeleton-surface overflow-hidden rounded-xl border"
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
        .watching-history-skeleton {
          --watching-sk-base: #171923;
          --watching-sk-highlight: #292d3a;
          --watching-sk-border: rgba(255,255,255,.08);
          --watching-sk-surface: #0d0f17;
        }

        .watching-history-skeleton .watching-skeleton-surface {
          background: var(--watching-sk-surface);
          border-color: var(--watching-sk-border);
        }

        .watching-history-skeleton .watching-skeleton-block {
          position: relative;
          overflow: hidden;
          border-radius: 7px;
          background: var(--watching-sk-base);
        }

        .watching-history-skeleton .watching-skeleton-block::after {
          position: absolute;
          inset: 0;
          content: "";
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent,
            var(--watching-sk-highlight),
            transparent
          );
          animation: watchingHistoryShimmer 1.5s infinite;
        }

        @keyframes watchingHistoryShimmer {
          100% { transform: translateX(100%); }
        }

        html[data-theme="light"] .watching-history-skeleton {
          --watching-sk-base: #e8ebf1;
          --watching-sk-highlight: #f8fafc;
          --watching-sk-border: rgba(15,23,42,.09);
          --watching-sk-surface: #ffffff;
        }

        html[data-theme="red"] .watching-history-skeleton {
          --watching-sk-base: #321116;
          --watching-sk-highlight: #572027;
          --watching-sk-border: rgba(248,70,80,.16);
          --watching-sk-surface: #190b10;
        }

        @media (prefers-reduced-motion: reduce) {
          .watching-history-skeleton .watching-skeleton-block::after {
            animation: none;
          }
        }
      `}</style>
    </div>
  )
}

function WatchingHistory() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [animeList, setAnimeList] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sortBy, setSortBy] = useState('recent')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let isMounted = true

    async function loadHistory() {
      if (!user?.id) {
        if (isMounted) {
          setAnimeList([])
          setError('')
          setLoading(false)
        }
        return
      }

      setLoading(true)
      setError('')

      const { data, error: fetchError } = await supabase
        .from('anime')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_watchlist', false)
        .eq('status', 'Watching')
        .order('created_at', { ascending: false })

      if (!isMounted) return

      if (fetchError) {
        console.error('Watching History Error:', fetchError)
        setError('Unable to load your watching history.')
        setAnimeList([])
      } else {
        setAnimeList(data || [])
      }

      setLoading(false)
    }

    loadHistory()

    return () => {
      isMounted = false
    }
  }, [user?.id, retryCount])

  const totalEpisodesWatched = animeList.reduce(
    (total, anime) => total + (Number(anime.episodes_watched) || 0),
    0,
  )

  const totalEpisodes = animeList.reduce(
    (total, anime) => total + (Number(anime.total_episodes) || 0),
    0,
  )

  const averageProgress = animeList.length
    ? animeList.reduce((total, anime) => {
        const watched = Number(anime.episodes_watched) || 0
        const episodes = Number(anime.total_episodes) || 0

        return total + (
          episodes > 0
            ? Math.min(100, (watched / episodes) * 100)
            : 0
        )
      }, 0) / animeList.length
    : 0

  const filteredAnime = useMemo(() => {
    return animeList
      .filter((anime) =>
        anime.title?.toLowerCase().includes(search.toLowerCase()),
      )
      .sort((a, b) => {
        const watchedA = Number(a.episodes_watched) || 0
        const watchedB = Number(b.episodes_watched) || 0

        if (sortBy === 'progress') {
          const progressA = a.total_episodes
            ? watchedA / a.total_episodes
            : 0

          const progressB = b.total_episodes
            ? watchedB / b.total_episodes
            : 0

          return progressB - progressA
        }

        if (sortBy === 'title') {
          return (a.title || '').localeCompare(b.title || '')
        }

        return new Date(b.created_at || 0) - new Date(a.created_at || 0)
      })
  }, [animeList, search, sortBy])

  if (loading) {
    return (
      <div className="watching-history-page min-h-full">
        <WatchingHistorySkeleton />
      </div>
    )
  }

  return (
    <div className="watching-history-page min-h-full space-y-5 pb-10 text-white sm:space-y-7 sm:pb-12">
      <style>{`
        .watching-history-page {
          color: #f8fafc;
        }

        html[data-theme="light"] .watching-history-page {
          color: #172033;
        }

        html[data-theme="light"] .watching-history-page .text-white {
          color: #172033 !important;
        }

        html[data-theme="light"] .watching-history-page .text-gray-200 {
          color: #334155 !important;
        }

        html[data-theme="light"] .watching-history-page .text-gray-300 {
          color: #475569 !important;
        }

        html[data-theme="light"] .watching-history-page .text-gray-400,
        html[data-theme="light"] .watching-history-page .text-gray-500,
        html[data-theme="light"] .watching-history-page .text-gray-600 {
          color: #64748b !important;
        }

        html[data-theme="light"] .watching-history-page [class*="bg-[#0d0f17]"] {
          background-color: #ffffff !important;
        }

        html[data-theme="light"] .watching-history-page [class*="bg-black/30"] {
          background-color: #f1f5f9 !important;
        }

        html[data-theme="light"] .watching-history-page [class*="border-white"] {
          border-color: rgba(15,23,42,.11) !important;
        }

        html[data-theme="light"] .watching-history-page [class*="bg-white/"] {
          background-color: rgba(15,23,42,.07) !important;
        }

        html[data-theme="light"] .watching-history-page input,
        html[data-theme="light"] .watching-history-page select {
          color: #172033 !important;
        }

        html[data-theme="light"] .watching-history-page input::placeholder {
          color: #94a3b8 !important;
        }

        html[data-theme="light"] .watching-history-page option {
          background: #ffffff;
          color: #172033;
        }

        html[data-theme="red"] .watching-history-page {
          color: #fff1f2;
        }

        html[data-theme="red"] .watching-history-page [class*="bg-[#0d0f17]"] {
          background-color: #190b10 !important;
        }

        html[data-theme="red"] .watching-history-page [class*="border-white"] {
          border-color: rgba(248,70,80,.17) !important;
        }

        html[data-theme="red"] .watching-history-page [class*="bg-white/"] {
          background-color: rgba(255,100,110,.10) !important;
        }

        html[data-theme="red"] .watching-history-page input,
        html[data-theme="red"] .watching-history-page select {
          color: #fff1f2 !important;
        }

        html[data-theme="red"] .watching-history-page option {
          background: #190b10;
          color: #fff1f2;
        }

        /* Theme-aware poster status badge */
        .watching-history-page .watching-status-badge {
          background: #dc2626;
          color: #ffffff;
          border-color: rgba(248,113,113,.4);
        }

        html[data-theme="light"] .watching-history-page .watching-status-badge {
          background: #dc2626 !important;
          color: #ffffff !important;
          border-color: rgba(220,38,38,.35) !important;
        }

        html[data-theme="red"] .watching-history-page .watching-status-badge {
          background: #991b1b !important;
          color: #ffffff !important;
          border-color: rgba(248,113,113,.4) !important;
        }

        /* Theme-aware Continue Watching button */
        .watching-history-page .watching-continue-button {
          background: linear-gradient(135deg, #dc2626, #b91c1c);
          color: #ffffff;
        }

        .watching-history-page .watching-continue-button:hover {
          background: linear-gradient(135deg, #ef4444, #dc2626);
        }

        html[data-theme="light"] .watching-history-page .watching-continue-button {
          background: linear-gradient(135deg, #dc2626, #b91c1c) !important;
          color: #ffffff !important;
        }

        html[data-theme="light"] .watching-history-page .watching-continue-button:hover {
          background: linear-gradient(135deg, #ef4444, #dc2626) !important;
        }

        html[data-theme="red"] .watching-history-page .watching-continue-button {
          background: linear-gradient(135deg, #b91c1c, #7f1d1d) !important;
          color: #ffffff !important;
        }

        html[data-theme="red"] .watching-history-page .watching-continue-button:hover {
          background: linear-gradient(135deg, #dc2626, #991b1b) !important;
        }
      `}</style>

      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f17] p-4 sm:p-6 lg:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-red-600/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-red-900/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2 text-red-400">
              <History size={18} />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] sm:text-xs sm:tracking-[0.25em]">
                Your Anime Activity
              </span>
            </div>

            <h1 className="text-2xl font-black tracking-tight sm:text-4xl">
              Watching <span className="text-red-500">History</span>
            </h1>

            <p className="mt-2 max-w-md text-xs leading-6 text-gray-400 sm:text-sm">
              Every episode brings you closer to the finish line.
              Pick up where you left off.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
            <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-3 backdrop-blur sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <Play size={15} className="fill-red-500 text-red-500 sm:size-4" />
                <span className="text-xl font-black sm:text-2xl">
                  {animeList.length}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
                Watching
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-3 backdrop-blur sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <Clock size={15} className="text-red-400 sm:size-4" />
                <span className="text-xl font-black sm:text-2xl">
                  {totalEpisodesWatched.toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
                Episodes Watched
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="min-w-0 rounded-xl border border-white/10 bg-[#0d0f17] p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-gray-500 sm:text-xs">
              Total Episodes
            </span>
            <Film size={16} className="shrink-0 text-red-400 sm:size-4.25" />
          </div>

          <p className="mt-3 text-xl font-bold text-white sm:text-2xl">
            {totalEpisodes.toLocaleString()}
          </p>

          <p className="mt-1 text-[10px] leading-4 text-gray-500 sm:text-xs">
            Across currently watching anime
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-white/10 bg-[#0d0f17] p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-gray-500 sm:text-xs">
              Average Progress
            </span>
            <Flame size={16} className="shrink-0 text-red-400 sm:size-4.25" />
          </div>

          <p className="mt-3 text-xl font-bold text-white sm:text-2xl">
            {averageProgress.toFixed(0)}%
          </p>

          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-linear-to-r from-red-600 to-red-400 transition-all duration-500"
              style={{ width: `${averageProgress}%` }}
            />
          </div>
        </div>

        <div className="col-span-2 min-w-0 rounded-xl border border-white/10 bg-[#0d0f17] p-3 sm:p-4 lg:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-gray-500 sm:text-xs">
              Remaining Episodes
            </span>
            <Clock size={16} className="shrink-0 text-red-400 sm:size-4.25" />
          </div>

          <p className="mt-3 text-xl font-bold text-white sm:text-2xl">
            {Math.max(0, totalEpisodes - totalEpisodesWatched).toLocaleString()}
          </p>

          <p className="mt-1 text-[10px] leading-4 text-gray-500 sm:text-xs">
            Based on available episode totals
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400 sm:flex-row sm:items-center">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 font-semibold transition hover:bg-red-500/10"
          >
            <RefreshCw size={14} />
            Try Again
          </button>
        </div>
      )}

      {/* Search and Sorting */}
      {animeList.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-white/10 bg-[#0d0f17] px-3 transition focus-within:border-red-500/50 sm:px-4">
            <Search size={18} className="shrink-0 text-gray-500" />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search your watching anime..."
              className="w-full min-w-0 bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-gray-600"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="shrink-0 p-1 text-gray-500 hover:text-white"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0d0f17] px-4 py-3.5 text-sm text-gray-300 outline-none focus:border-red-500/50 sm:w-auto"
          >
            <option value="recent">Recently Added</option>
            <option value="progress">Most Progress</option>
            <option value="title">Alphabetical</option>
          </select>
        </div>
      )}

      {/* Empty / Results */}
      {animeList.length === 0 ? (
        <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0d0f17] px-5 py-10 text-center sm:px-6">
          <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
            <History size={34} className="text-red-500" />
          </div>

          <h2 className="text-lg font-bold text-white sm:text-xl">
            Nothing to Watch Yet
          </h2>

          <p className="mt-2 max-w-sm text-xs leading-6 text-gray-500 sm:text-sm">
            Anime marked as Watching in your collection will appear here.
            Start watching something and track your progress.
          </p>

          <button
            type="button"
            onClick={() => navigate('/collection')}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-red-600 to-red-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-red-950/30 transition hover:from-red-500 hover:to-red-600 sm:w-auto sm:px-6"
          >
            <Tv size={16} />
            Go to My Collection
            <ArrowRight size={15} />
          </button>
        </div>
      ) : filteredAnime.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0d0f17] p-8 text-center sm:p-12">
          <Search size={30} className="mx-auto text-gray-600" />

          <p className="mt-4 text-sm text-gray-400">
            No anime matches your search.
          </p>

          <button
            type="button"
            onClick={() => setSearch('')}
            className="mt-3 text-sm font-semibold text-red-400 hover:text-red-300"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <Sparkles size={17} className="shrink-0 text-red-400" />
              <h2 className="text-sm font-bold text-white">
                Continue Watching
              </h2>
            </div>

            <span className="shrink-0 text-xs text-gray-500">
              {filteredAnime.length} anime
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {filteredAnime.map((anime) => {
              const watched = Number(anime.episodes_watched) || 0
              const total = Number(anime.total_episodes) || 0

              const progress = total > 0
                ? Math.min(100, (watched / total) * 100)
                : 0

              return (
                <div
                  key={anime.id}
                  className="group min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#0d0f17] transition duration-300 hover:-translate-y-1 hover:border-red-500/50 hover:shadow-xl hover:shadow-red-950/20"
                >
                  {/* Poster */}
                  <button
                    type="button"
                    onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                    className="relative block aspect-3/4 w-full cursor-pointer overflow-hidden bg-[#171923] text-left"
                    title="View anime details"
                  >
                    {anime.image_url ? (
                      <img
                        src={anime.image_url}
                        alt={anime.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-gray-600">
                        <Tv size={36} />
                      </div>
                    )}

                    <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/90 via-transparent to-black/20" />

                    <span className="absolute bottom-2 left-2 max-w-[65%] truncate rounded-md border border-white/10 bg-black/60 px-2 py-1 text-[9px] font-semibold text-gray-200 backdrop-blur sm:bottom-3 sm:left-3 sm:text-[10px]">
                      {anime.anime_type || 'Anime'}
                    </span>

                    <span className="watching-status-badge absolute right-2 top-2 rounded-md border px-2 py-1 text-[9px] font-bold shadow-lg sm:right-3 sm:top-3 sm:px-2.5 sm:text-[10px]">
                      WATCHING
                    </span>
                  </button>

                  {/* Content */}
                  <div className="space-y-3 p-2.5 sm:p-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                      className="line-clamp-2 min-h-10 w-full text-left text-xs font-bold leading-5 text-white transition hover:text-red-400 sm:text-sm"
                      title={anime.title}
                    >
                      {anime.title}
                    </button>

                    {/* Episode Progress */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-1 text-[10px] sm:text-[11px]">
                        <span className="text-gray-500">
                          Episode Progress
                        </span>

                        <span className="shrink-0 font-semibold text-gray-300">
                          {watched}/{total || '?'}
                        </span>
                      </div>

                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-red-600 to-red-400 transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <p className="mt-1.5 text-right text-[10px] font-semibold text-red-400">
                        {progress.toFixed(0)}% completed
                      </p>
                    </div>

                    {/* Continue Watching */}
                    <button
                      type="button"
                      onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                      className="watching-continue-button flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-1.5 py-2.5 text-[10px] font-bold transition sm:gap-2 sm:text-xs"
                    >
                      <Play size={12} className="shrink-0 fill-current sm:size-3.25" />
                      <span className="truncate">Continue Watching</span>
                      <ArrowRight size={12} className="shrink-0 sm:size-3.25" />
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

export default WatchingHistory
