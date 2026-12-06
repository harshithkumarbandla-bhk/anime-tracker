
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

      const { data, error: fetchError } = await supabase
        .from('anime')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_favourite', true)
        .order('created_at', { ascending: false })

      if (!active) return

      if (fetchError) {
        console.error('Favourites Error:', fetchError)
        setError('Unable to load your favourites.')
      } else {
        setAnimeList(data || [])
        setError('')
      }

      setLoading(false)
    }

    fetchFavourites()

    return () => {
      active = false
    }
  }, [user?.id])

  async function removeFavourite(anime) {
    if (!user?.id) return

    setUpdatingId(anime.id)
    setError('')
    setMessage('')

    const { error: updateError } = await supabase
      .from('anime')
      .update({ is_favourite: false })
      .eq('id', anime.id)
      .eq('user_id', user.id)

    if (updateError) {
      console.error('Remove Favourite Error:', updateError)
      setError('Unable to remove anime from favourites.')
    } else {
      setAnimeList((current) =>
        current.filter((item) => item.id !== anime.id),
      )
      setMessage(`${anime.title} removed from favourites.`)
    }

    setUpdatingId(null)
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
    (total, anime) => total + Number(anime.episodes_watched || 0),
    0,
  )

  const completedAnime = animeList.filter(
    (anime) => anime.status === 'Completed',
  ).length

  const filteredAnime = animeList
    .filter((anime) =>
      anime.title?.toLowerCase().includes(search.toLowerCase()),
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
    <div className="min-h-full space-y-7 pb-12">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f17] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-red-600/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-red-900/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-red-400">
              <Heart size={17} className="fill-current" />
              <span className="text-xs font-bold uppercase tracking-[0.25em]">
                Your Personal Collection
              </span>
            </div>

            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              My <span className="text-red-500">Favourites</span>
            </h1>

            <p className="mt-2 max-w-md text-sm text-gray-400">
              Your most-loved anime, all in one place. Your collection,
              your memories, your favourites.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-white/10 bg-black/30 px-5 py-4 backdrop-blur">
              <div className="flex items-center gap-2">
                <Heart size={16} className="fill-red-500 text-red-500" />
                <span className="text-2xl font-black text-white">
                  {animeList.length}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-500">Favourites</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/30 px-5 py-4 backdrop-blur">
              <div className="flex items-center gap-2">
                <Star size={16} className="fill-yellow-400 text-yellow-400" />
                <span className="text-2xl font-black text-white">
                  {averageRating}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-500">Avg. Rating</p>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#0d0f17] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Episodes Watched</span>
            <Tv size={17} className="text-red-400" />
          </div>
          <p className="mt-3 text-2xl font-bold text-white">
            {totalEpisodes.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-gray-500">Across your favourites</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0d0f17] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Completed</span>
            <Film size={17} className="text-red-400" />
          </div>
          <p className="mt-3 text-2xl font-bold text-white">
            {completedAnime}
          </p>
          <p className="mt-1 text-xs text-gray-500">Finished favourites</p>
        </div>

        <div className="col-span-2 rounded-xl border border-white/10 bg-[#0d0f17] p-4 lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Rated Anime</span>
            <Star size={17} className="text-yellow-400" />
          </div>
          <p className="mt-3 text-2xl font-bold text-white">
            {ratedAnime.length}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Anime with your personal rating
          </p>
        </div>
      </div>

      {/* Notifications */}
      {message && (
        <div className="flex items-center justify-between rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
          {message}
          <button
            onClick={() => setMessage('')}
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
          <button
            onClick={() => setError('')}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Search and Sorting */}
      {!loading && animeList.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex flex-1 items-center gap-3 rounded-xl border border-white/10 bg-[#0d0f17] px-4 transition focus-within:border-red-500/50">
            <Search size={18} className="shrink-0 text-gray-500" />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search your favourite anime..."
              className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-gray-600"
            />

            {search && (
              <button
                onClick={() => setSearch('')}
                className="text-gray-500 transition hover:text-white"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="rounded-xl border border-white/10 bg-[#0d0f17] px-4 py-3 text-sm text-gray-300 outline-none transition focus:border-red-500/50"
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
        <div className="rounded-2xl border border-white/10 bg-[#0d0f17] px-6 py-20 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
            <Heart size={34} className="text-red-500" />
          </div>

          <h2 className="mt-6 text-xl font-bold text-white">
            No Favourites Yet
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
            Your favourite anime will appear here. Visit your collection
            and tap the heart button on any anime you love.
          </p>

          <button
            onClick={() => navigate('/collection')}
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-red-600 to-red-700 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-red-950/30 transition hover:from-red-500 hover:to-red-600"
          >
            <Heart size={16} />
            Explore My Collection
            <ArrowRight size={15} />
          </button>
        </div>
      ) : filteredAnime.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0d0f17] p-12 text-center">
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
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={17} className="text-red-400" />
              <h2 className="text-sm font-bold text-white">
                Your Favourite Anime
              </h2>
            </div>

            <span className="text-xs text-gray-500">
              Showing {filteredAnime.length} of {animeList.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filteredAnime.map((anime) => {
              const progress =
                anime.total_episodes > 0
                  ? Math.min(
                      100,
                      ((anime.episodes_watched || 0) /
                        anime.total_episodes) *
                        100,
                    )
                  : 0

              return (
                <div
                  key={anime.id}
                  className="group overflow-hidden rounded-xl border border-white/10 bg-[#0d0f17] transition duration-300 hover:-translate-y-1 hover:border-red-500/50 hover:shadow-xl hover:shadow-red-950/20"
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
                          <Tv size={36} className="text-gray-600" />
                        </div>
                      )}
                    </button>

                    <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/90 via-black/5 to-black/20" />

                    <span className="absolute bottom-3 left-3 rounded-md border border-white/10 bg-black/60 px-2 py-1 text-[10px] font-semibold text-gray-200 backdrop-blur">
                      {anime.anime_type || 'Anime'}
                    </span>

                    <button
                      onClick={() => removeFavourite(anime)}
                      disabled={updatingId === anime.id}
                      title="Remove from favourites"
                      aria-label={`Remove ${anime.title} from favourites`}
                      className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/60 text-red-400 backdrop-blur transition hover:scale-110 hover:bg-red-600 hover:text-white disabled:opacity-50"
                    >
                      {updatingId === anime.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Heart size={16} className="fill-current" />
                      )}
                    </button>

                    {anime.rating > 0 && (
                      <div className="absolute left-3 top-3 flex items-center gap-1 rounded-md border border-white/10 bg-black/60 px-2 py-1 text-xs font-bold text-yellow-400 backdrop-blur">
                        <Star size={11} className="fill-current" />
                        {anime.rating}
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="space-y-3 p-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                      className="line-clamp-2 min-h-10 w-full text-left text-sm font-bold text-white transition hover:text-red-400"
                    >
                      {anime.title}
                    </button>

                    <div className="flex items-center justify-between gap-2">
                      <span className="max-w-[65%] truncate rounded-md border border-red-500/20 bg-red-500/10 px-2 py-1 text-[10px] font-semibold text-red-300">
                        {anime.status || 'Planning'}
                      </span>

                      <span className="text-[10px] text-gray-500">
                        {anime.total_episodes || '?'} EP
                      </span>
                    </div>

                    {/* Progress */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between text-[10px] text-gray-500">
                        <span className="flex items-center gap-1">
                          <Play size={10} />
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
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 py-2.5 text-xs font-semibold text-gray-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                    >
                      View Details
                      <ArrowRight size={13} />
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
