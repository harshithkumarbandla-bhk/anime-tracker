
import { useEffect, useState } from 'react'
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
} from 'lucide-react'

import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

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

  useEffect(() => {
    let active = true

    async function fetchFavourites() {
      if (!user?.id) {
        if (active) {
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
        .eq('is_favourite', true)
        .order('created_at', { ascending: false })

      if (!active) return

      if (fetchError) {
        console.error('Favourites Error:', fetchError)
        setError('Unable to load your favourites.')
      } else {
        setAnimeList(data || [])
      }

      setLoading(false)
    }

    fetchFavourites()

    return () => {
      active = false
    }
  }, [user?.id])

  async function removeFavourite(anime) {
    if (!user?.id || updatingId) return

    setUpdatingId(anime.id)
    setError('')
    setMessage('')

    const { error: updateError } = await supabase
      .from('anime')
      .update({ is_favourite: false })
      .eq('id', anime.id)
      .eq('user_id', user.id)
      .eq('is_watchlist', false)

    if (updateError) {
      console.error('Remove Favourite Error:', updateError)
      setError('Unable to remove anime from favourites.')
    } else {
      setAnimeList((current) =>
        current.filter((item) => item.id !== anime.id)
      )
      setMessage(`${anime.title} removed from favourites.`)
    }

    setUpdatingId(null)
  }

  const ratedAnime = animeList.filter(
    (anime) => Number(anime.rating) > 0
  )

  const averageRating = ratedAnime.length
    ? (
        ratedAnime.reduce(
          (total, anime) => total + Number(anime.rating),
          0
        ) / ratedAnime.length
      ).toFixed(1)
    : '—'

  const totalEpisodes = animeList.reduce(
    (total, anime) => total + Number(anime.episodes_watched || 0),
    0
  )

  const completedAnime = animeList.filter(
    (anime) => anime.status === 'Completed'
  ).length

  const filteredAnime = animeList
    .filter((anime) =>
      anime.title?.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'rating') {
        return Number(b.rating || 0) - Number(a.rating || 0)
      }

      if (sortBy === 'progress') {
        const progressA = a.total_episodes
          ? a.episodes_watched / a.total_episodes
          : 0

        const progressB = b.total_episodes
          ? b.episodes_watched / b.total_episodes
          : 0

        return progressB - progressA
      }

      return new Date(b.created_at || 0) - new Date(a.created_at || 0)
    })

  return (
    <div className="min-w-0 space-y-5 pb-28 sm:space-y-7 sm:pb-10">

      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f17] p-4 sm:p-6 lg:p-8">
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

            <h1 className="text-2xl font-black tracking-tight text-white sm:text-4xl">
              My <span className="text-red-500">Favourites</span>
            </h1>

            <p className="mt-2 max-w-md text-xs leading-5 text-gray-400 sm:text-sm">
              Your most-loved anime, all in one place. Your collection,
              your memories, your favourites.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
            <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-3 backdrop-blur sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <Heart size={15} className="fill-red-500 text-red-500" />
                <span className="text-xl font-black text-white sm:text-2xl">
                  {animeList.length}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
                Favourites
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-3 backdrop-blur sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <Star size={15} className="fill-yellow-400 text-yellow-400" />
                <span className="text-xl font-black text-white sm:text-2xl">
                  {averageRating}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
                Avg. Rating
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="min-w-0 rounded-xl border border-white/10 bg-[#0d0f17] p-3 sm:p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] text-gray-500 sm:text-xs">
              Episodes Watched
            </span>
            <Tv size={16} className="shrink-0 text-red-400" />
          </div>
          <p className="mt-3 text-xl font-bold text-white sm:text-2xl">
            {totalEpisodes.toLocaleString()}
          </p>
          <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
            Across your favourites
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-white/10 bg-[#0d0f17] p-3 sm:p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] text-gray-500 sm:text-xs">
              Completed
            </span>
            <Film size={16} className="shrink-0 text-red-400" />
          </div>
          <p className="mt-3 text-xl font-bold text-white sm:text-2xl">
            {completedAnime}
          </p>
          <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
            Finished favourites
          </p>
        </div>

        <div className="col-span-2 min-w-0 rounded-xl border border-white/10 bg-[#0d0f17] p-3 sm:col-span-1 sm:p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] text-gray-500 sm:text-xs">
              Rated Anime
            </span>
            <Star size={16} className="shrink-0 text-yellow-400" />
          </div>
          <p className="mt-3 text-xl font-bold text-white sm:text-2xl">
            {ratedAnime.length}
          </p>
          <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
            Anime with your personal rating
          </p>
        </div>
      </div>

      {/* Notifications */}
      {message && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-xs text-green-400 sm:text-sm">
          <span>{message}</span>
          <button
            onClick={() => setMessage('')}
            aria-label="Dismiss message"
            className="shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400 sm:text-sm">
          <span>{error}</span>
          <button
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Search and Sorting */}
      {!loading && animeList.length > 0 && (
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-white/10 bg-[#0d0f17] px-3 transition focus-within:border-red-500/50 sm:px-4">
            <Search size={18} className="shrink-0 text-gray-500" />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search your favourite anime..."
              className="min-w-0 w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-gray-600"
            />

            {search && (
              <button
                onClick={() => setSearch('')}
                className="shrink-0 text-gray-500 transition hover:text-white"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0d0f17] px-4 py-3 text-sm text-gray-300 outline-none transition focus:border-red-500/50 sm:w-auto"
          >
            <option value="recent">Recently Added</option>
            <option value="rating">Highest Rated</option>
            <option value="progress">Most Progress</option>
          </select>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-white/10 bg-[#0d0f17] py-20">
          <Loader2 size={30} className="animate-spin text-red-500" />
          <p className="text-sm text-gray-400">
            Loading your favourites...
          </p>
        </div>
      ) : animeList.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0d0f17] px-4 py-16 text-center sm:px-6 sm:py-20">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
            <Heart size={34} className="text-red-500" />
          </div>

          <h2 className="mt-6 text-xl font-bold text-white">
            No Favourites Yet
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-gray-500 sm:text-sm">
            Your favourite anime will appear here. Visit your collection
            and tap the heart button on any anime you love.
          </p>

          <button
            onClick={() => navigate('/collection')}
            className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-red-600 to-red-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-red-950/30 transition hover:from-red-500 hover:to-red-600 sm:w-auto sm:px-6"
          >
            <Heart size={16} />
            Explore My Collection
            <ArrowRight size={15} />
          </button>
        </div>
      ) : filteredAnime.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0d0f17] p-8 text-center sm:p-12">
          <Search size={30} className="mx-auto text-gray-600" />
          <p className="mt-4 text-sm text-gray-400">
            No favourites match your search.
          </p>
          <button
            onClick={() => setSearch('')}
            className="mt-3 text-sm font-semibold text-red-400 hover:text-red-300"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles size={17} className="text-red-400" />
              <h2 className="text-sm font-bold text-white">
                Your Favourite Anime
              </h2>
            </div>

            <span className="text-[10px] text-gray-500 sm:text-xs">
              Showing {filteredAnime.length} of {animeList.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filteredAnime.map((anime) => {
              const progress =
                anime.total_episodes > 0
                  ? Math.min(
                      100,
                      ((Number(anime.episodes_watched) || 0) /
                        Number(anime.total_episodes)) *
                        100
                    )
                  : 0

              return (
                <div
                  key={anime.id}
                  className="group min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#0d0f17] transition duration-300 hover:border-red-500/50 hover:shadow-xl hover:shadow-red-950/20 sm:hover:-translate-y-1"
                >
                  {/* Poster */}
                  <div className="relative aspect-3/4 overflow-hidden bg-[#171923]">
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
                          <Tv size={30} className="text-gray-600" />
                        </div>
                      )}
                    </button>

                    <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/90 via-black/5 to-black/20" />

                    <span className="absolute bottom-2 left-2 max-w-[75%] truncate rounded-md border border-white/10 bg-black/60 px-2 py-1 text-[9px] font-semibold text-gray-200 backdrop-blur sm:bottom-3 sm:left-3 sm:text-[10px]">
                      {anime.anime_type || 'Anime'}
                    </span>

                    <button
                      onClick={() => removeFavourite(anime)}
                      disabled={updatingId === anime.id}
                      title="Remove from favourites"
                      aria-label={`Remove ${anime.title} from favourites`}
                      className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/60 text-red-400 backdrop-blur transition hover:bg-red-600 hover:text-white disabled:opacity-50 sm:right-3 sm:top-3 sm:h-9 sm:w-9"
                    >
                      {updatingId === anime.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Heart size={15} className="fill-current" />
                      )}
                    </button>

                    {Number(anime.rating) > 0 && (
                      <div className="absolute left-2 top-2 flex items-center gap-1 rounded-md border border-white/10 bg-black/60 px-1.5 py-1 text-[10px] font-bold text-yellow-400 backdrop-blur sm:left-3 sm:top-3 sm:px-2 sm:text-xs">
                        <Star size={10} className="fill-current" />
                        {anime.rating}
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="space-y-2 p-2.5 sm:space-y-3 sm:p-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                      className="line-clamp-2 min-h-10 w-full wrap-break-words text-left text-xs font-bold text-white transition hover:text-red-400 sm:text-sm"
                    >
                      {anime.title}
                    </button>

                    <div className="flex min-w-0 items-center justify-between gap-1">
                      <span className="max-w-[65%] truncate rounded-md border border-red-500/20 bg-red-500/10 px-1.5 py-1 text-[9px] font-semibold text-red-300 sm:px-2 sm:text-[10px]">
                        {anime.status || 'Planning'}
                      </span>

                      <span className="shrink-0 text-[9px] text-gray-500 sm:text-[10px]">
                        {anime.total_episodes || '?'} EP
                      </span>
                    </div>

                    {/* Progress */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-1 text-[9px] text-gray-500 sm:text-[10px]">
                        <span className="flex items-center gap-1">
                          <Play size={9} />
                          Progress
                        </span>
                        <span className="font-semibold text-gray-300">
                          {anime.episodes_watched || 0}/
                          {anime.total_episodes || '?'}
                        </span>
                      </div>

                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-red-600 to-red-400 transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    <button
                      onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 py-2.5 text-[10px] font-semibold text-gray-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 sm:gap-2 sm:text-xs"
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
