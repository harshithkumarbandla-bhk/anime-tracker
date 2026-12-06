
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  History,
  Loader2,
  Tv,
  Play,
  ArrowRight,
  Search,
  Clock,
  Flame,
  Film,
  X,
  Sparkles,
} from 'lucide-react'

import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

function WatchingHistory() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [animeList, setAnimeList] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sortBy, setSortBy] = useState('recent')

  useEffect(() => {
    let isMounted = true

    async function fetchWatchingHistory() {
      if (!user?.id) {
        if (isMounted) {
          setAnimeList([])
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
      } else {
        setAnimeList(data || [])
      }

      setLoading(false)
    }

    fetchWatchingHistory()

    return () => {
      isMounted = false
    }
  }, [user?.id])

  const totalEpisodesWatched = animeList.reduce(
    (total, anime) =>
      total + (Number(anime.episodes_watched) || 0),
    0,
  )

  const totalEpisodes = animeList.reduce(
    (total, anime) =>
      total + (Number(anime.total_episodes) || 0),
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

  const filteredAnime = animeList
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

  return (
    <div className="min-h-full space-y-5 pb-10 text-white sm:space-y-7 sm:pb-12">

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

      {/* Search and Sorting */}
      {!loading && animeList.length > 0 && (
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

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-white/10 bg-[#0d0f17]">
          <Loader2 size={30} className="animate-spin text-red-500" />
          <p className="text-sm text-gray-400">
            Loading your watching history...
          </p>
        </div>
      ) : animeList.length === 0 ? (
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
          {/* Section Header */}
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

          {/* Anime Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {filteredAnime.map((anime) => {
              const watched = Number(anime.episodes_watched) || 0
              const total = Number(anime.total_episodes) || 0

              const progress =
                total > 0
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

                    <span className="absolute right-2 top-2 rounded-md border border-red-500/30 bg-red-600/90 px-2 py-1 text-[9px] font-bold text-white shadow-lg sm:right-3 sm:top-3 sm:px-2.5 sm:text-[10px]">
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

                    {/* Actions */}
                    <button
                      type="button"
                      onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                      className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-red-600 to-red-700 px-1.5 py-2.5 text-[10px] font-bold text-white transition hover:from-red-500 hover:to-red-600 sm:gap-2 sm:text-xs"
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
