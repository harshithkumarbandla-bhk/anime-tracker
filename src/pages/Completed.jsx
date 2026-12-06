
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Trophy,
  Search,
  Star,
  Tv,
  Loader2,
  RotateCcw,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Layers3,
  Film,
  CheckCircle2,
  X,
  AlertTriangle,
} from 'lucide-react'

import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

function Completed() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [animeList, setAnimeList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [selectedFranchiseId, setSelectedFranchiseId] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  // Fetch completed anime from My Collection only.
  useEffect(() => {
    let active = true

    async function fetchCompleted() {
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
        .eq('status', 'Completed')
        .order('created_at', { ascending: false })

      if (!active) return

      if (fetchError) {
        console.error('Completed Anime Error:', fetchError)
        setError('Unable to load completed anime.')
      } else {
        setAnimeList(data || [])
      }

      setLoading(false)
    }

    fetchCompleted()

    return () => {
      active = false
    }
  }, [user?.id])

  // Group completed anime into franchises.
  const franchises = (() => {
    const groups = {}

    animeList.forEach((anime) => {
      const normalizedName = anime.franchise_name
        ?.trim()
        .toLowerCase()

      const key = anime.franchise_id
        ? `franchise-${anime.franchise_id}`
        : normalizedName
          ? `franchise-name-${normalizedName}`
          : `individual-${anime.id}`

      if (!groups[key]) {
        groups[key] = {
          id: key,
          name: anime.franchise_name || anime.title,
          anime: [],
        }
      }

      groups[key].anime.push(anime)
    })

    return Object.values(groups)
      .map((group) => ({
        ...group,
        anime: group.anime.sort((a, b) => {
          if (a.relation_type === 'MAIN') return -1
          if (b.relation_type === 'MAIN') return 1

          return (a.title || '').localeCompare(b.title || '')
        }),
      }))
      .sort((a, b) => {
        const aDate = a.anime[0]?.created_at || ''
        const bDate = b.anime[0]?.created_at || ''

        return bDate.localeCompare(aDate)
      })
  })()

  // Search franchises.
  const filteredFranchises = franchises.filter((franchise) => {
    const query = search.toLowerCase().trim()

    if (!query) return true

    return (
      franchise.name?.toLowerCase().includes(query) ||
      franchise.anime.some((anime) =>
        anime.title?.toLowerCase().includes(query),
      )
    )
  })

  const selectedFranchise = franchises.find(
    (franchise) => franchise.id === selectedFranchiseId,
  )

  // Statistics.
  const averageRating = animeList.length
    ? (
        animeList.reduce(
          (total, anime) => total + (Number(anime.rating) || 0),
          0,
        ) / animeList.length
      ).toFixed(1)
    : '0.0'

  const totalEpisodes = animeList.reduce(
    (total, anime) =>
      total + (Number(anime.total_episodes) || 0),
    0,
  )

  // Update anime rating.
  async function updateRating(anime, rating) {
    if (!user?.id || updatingId) return

    setUpdatingId(anime.id)
    setError('')
    setMessage('')

    const newRating = rating === '' ? null : Number(rating)

    const { error: updateError } = await supabase
      .from('anime')
      .update({ rating: newRating })
      .eq('id', anime.id)
      .eq('user_id', user.id)
      .eq('is_watchlist', false)

    if (updateError) {
      console.error('Rating Error:', updateError)
      setError('Unable to update rating.')
    } else {
      setAnimeList((previous) =>
        previous.map((item) =>
          item.id === anime.id
            ? { ...item, rating: newRating }
            : item,
        ),
      )

      setMessage(`Rating updated for ${anime.title}.`)
    }

    setUpdatingId(null)
  }

  // Move anime back to Watching.
  async function moveToWatching(anime) {
    if (!user?.id || updatingId) return

    setUpdatingId(anime.id)
    setError('')
    setMessage('')

    const { error: updateError } = await supabase
      .from('anime')
      .update({ status: 'Watching' })
      .eq('id', anime.id)
      .eq('user_id', user.id)
      .eq('is_watchlist', false)

    if (updateError) {
      console.error('Status Update Error:', updateError)
      setError('Unable to update anime status.')
    } else {
      setAnimeList((previous) =>
        previous.filter((item) => item.id !== anime.id),
      )

      setMessage(`${anime.title} moved back to Watching.`)

      if (
        selectedFranchise &&
        selectedFranchise.anime.length === 1
      ) {
        setSelectedFranchiseId(null)
      }
    }

    setUpdatingId(null)
  }

  // Open animated delete confirmation.
  function removeAnime(anime) {
    setDeleteTarget(anime)
  }

  // Confirm and remove only the selected anime.
  async function confirmRemoveAnime() {
    if (!deleteTarget || !user?.id || updatingId) return

    const anime = deleteTarget

    setDeleteTarget(null)
    setUpdatingId(anime.id)
    setError('')
    setMessage('')

    const { error: deleteError } = await supabase
      .from('anime')
      .delete()
      .eq('id', anime.id)
      .eq('user_id', user.id)
      .eq('is_watchlist', false)

    if (deleteError) {
      console.error('Delete Error:', deleteError)
      setError('Unable to remove anime.')
    } else {
      setAnimeList((previous) =>
        previous.filter((item) => item.id !== anime.id),
      )

      setMessage(`${anime.title} removed from your collection.`)

      if (
        selectedFranchise &&
        selectedFranchise.anime.length === 1
      ) {
        setSelectedFranchiseId(null)
      }
    }

    setUpdatingId(null)
  }

  function openAnime(anime) {
    navigate(`/anime/${anime.anilist_id}`)
  }

  // Calculate franchise statistics.
  function getFranchiseStats(franchise) {
    const episodes = franchise.anime.reduce(
      (total, anime) =>
        total + (Number(anime.total_episodes) || 0),
      0,
    )

    const ratedAnime = franchise.anime.filter(
      (anime) => anime.rating !== null && anime.rating !== '',
    )

    const rating = ratedAnime.length
      ? (
          ratedAnime.reduce(
            (total, anime) => total + Number(anime.rating || 0),
            0,
          ) / ratedAnime.length
        ).toFixed(1)
      : '—'

    return { episodes, rating }
  }

  return (
    <div className="min-h-full space-y-5 pb-10 sm:space-y-7">

      {/* Header */}
      <section className="relative isolate overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f17] p-4 shadow-2xl shadow-black/20 sm:p-7">
        <div className="absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full bg-red-600/10 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 -z-10 h-52 w-52 rounded-full bg-red-900/10 blur-3xl" />

        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2 text-red-400">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10">
                <Trophy size={16} />
              </div>

              <span className="text-[10px] font-bold uppercase tracking-[0.2em]">
                Your Achievements
              </span>
            </div>

            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              Completed Anime
            </h1>

            <p className="mt-2 max-w-md text-xs leading-6 text-gray-400 sm:text-sm">
              Your finished anime journey, all in one place. Every completed
              season, movie and special.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
            <StatCard
              icon={<CheckCircle2 size={16} />}
              value={animeList.length}
              label="Completed"
            />

            <StatCard
              icon={<Layers3 size={16} />}
              value={franchises.length}
              label="Franchises"
            />

            <StatCard
              icon={<Star size={16} fill="currentColor" />}
              value={averageRating}
              label="Avg. Rating"
              highlight
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-white/8 pt-4 text-[10px] text-gray-400 sm:mt-6 sm:gap-4 sm:pt-5 sm:text-xs">
          <span className="flex items-center gap-2">
            <Tv size={14} className="text-red-400" />
            {totalEpisodes.toLocaleString()} Total Episodes
          </span>

          <span className="flex items-center gap-2">
            <Film size={14} className="text-red-400" />
            {franchises.length} Franchise Groups
          </span>
        </div>
      </section>

      {/* Messages */}
      {message && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-green-500/20 bg-green-500/8 px-4 py-3 text-xs text-green-400">
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage('')}
            aria-label="Dismiss message"
            className="shrink-0"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-400">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="shrink-0"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-[#0d0f17]">
          <Loader2 size={30} className="animate-spin text-red-500" />
          <p className="text-xs text-gray-500">
            Loading completed anime...
          </p>
        </div>
      ) : animeList.length === 0 ? (

        /* Empty State */
        <div className="rounded-2xl border border-white/10 bg-[#0d0f17] px-5 py-14 text-center sm:px-6 sm:py-16">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 shadow-lg shadow-red-950/20">
            <Trophy size={30} className="text-red-400" />
          </div>

          <h2 className="mt-5 text-lg font-bold text-white">
            No Completed Anime Yet
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-gray-500 sm:text-sm">
            Anime you finish will appear here automatically when you change
            their status to Completed.
          </p>

          <button
            type="button"
            onClick={() => navigate('/collection')}
            className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#e50914] to-[#a5000a] px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-red-950/30 transition hover:brightness-110"
          >
            Go to My Collection
            <ArrowRight size={14} />
          </button>
        </div>

      ) : selectedFranchise ? (

        /* Franchise Details */
        <section className="space-y-5 sm:space-y-6">

          <button
            type="button"
            onClick={() => setSelectedFranchiseId(null)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 bg-[#0d0f17] px-4 py-2.5 text-xs font-semibold text-gray-300 transition hover:border-red-500/40 hover:text-white"
          >
            <ArrowLeft size={15} />
            Back to Completed Franchises
          </button>

          {/* Franchise Banner */}
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f17] p-4 sm:p-7">
            <div className="absolute -right-16 -top-20 h-64 w-64 bg-red-600/10 blur-3xl" />

            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
              <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#191c27]">
                {selectedFranchise.anime[0]?.image_url ? (
                  <img
                    src={selectedFranchise.anime[0].image_url}
                    alt={selectedFranchise.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Tv size={30} className="text-gray-600" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-red-400">
                  <Layers3 size={11} />
                  Franchise
                </span>

                <h2 className="mt-3 wrap-break-words text-xl font-black text-white sm:text-2xl">
                  {selectedFranchise.name}
                </h2>

                <p className="mt-2 text-xs text-gray-400">
                  {selectedFranchise.anime.length} completed titles
                </p>

                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[10px] text-gray-400 sm:text-[11px]">
                  <span className="flex items-center gap-1.5">
                    <Tv size={13} className="text-red-400" />
                    {getFranchiseStats(selectedFranchise).episodes} Episodes
                  </span>

                  <span className="flex items-center gap-1.5">
                    <Star size={13} className="text-yellow-400" />
                    {getFranchiseStats(selectedFranchise).rating} Rating
                  </span>

                  <span className="flex items-center gap-1.5 text-green-400">
                    <CheckCircle2 size={13} />
                    All Completed
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Anime List Heading */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white">
                Completed Anime
              </h3>
              <p className="mt-1 text-[10px] leading-5 text-gray-500 sm:text-[11px]">
                All completed seasons, movies and specials in this franchise.
              </p>
            </div>

            <span className="rounded-lg border border-white/8 bg-[#0d0f17] px-3 py-2 text-[10px] font-semibold text-gray-400">
              {selectedFranchise.anime.length} Titles
            </span>
          </div>

          {/* Anime Poster Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-5">
            {selectedFranchise.anime.map((anime) => (
              <div
                key={anime.id}
                className="group min-w-0 overflow-hidden rounded-xl border border-white/8 bg-[#0d0f17] transition duration-300 hover:-translate-y-1 hover:border-red-500/30 hover:shadow-xl hover:shadow-red-950/10"
              >
                {/* Poster */}
                <button
                  type="button"
                  onClick={() => openAnime(anime)}
                  className="relative block aspect-3/4 w-full overflow-hidden bg-[#191c27]"
                >
                  {anime.image_url ? (
                    <img
                      src={anime.image_url}
                      alt={anime.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Tv size={30} className="text-gray-600" />
                    </div>
                  )}

                  <div className="absolute inset-0 bg-linear-to-t from-black/90 via-transparent to-transparent" />

                  <span className="absolute bottom-2 left-2 max-w-[60%] truncate rounded-md border border-white/10 bg-black/60 px-2 py-1 text-[9px] font-semibold text-gray-200 sm:bottom-3 sm:left-3 sm:px-2.5">
                    {anime.anime_type || 'Anime'}
                  </span>

                  <span className="absolute right-2 top-2 flex items-center gap-1 rounded-md border border-green-500/20 bg-black/70 px-2 py-1 text-[8px] font-bold text-green-400 sm:right-3 sm:top-3 sm:text-[9px]">
                    <CheckCircle2 size={10} />
                    Completed
                  </span>
                </button>

                {/* Anime Details */}
                <div className="space-y-3 p-2.5 sm:p-3">
                  <button
                    type="button"
                    onClick={() => openAnime(anime)}
                    className="line-clamp-2 min-h-10 w-full text-left text-xs font-bold leading-5 text-white transition hover:text-red-400"
                  >
                    {anime.title}
                  </button>

                  <div className="flex items-center justify-between gap-2 text-[9px] text-gray-500 sm:text-[10px]">
                    <span className="flex items-center gap-1">
                      <Tv size={11} />
                      {anime.total_episodes || '?'} Episodes
                    </span>

                    {anime.relation_type && (
                      <span className="truncate text-gray-600">
                        {anime.relation_type.replaceAll('_', ' ')}
                      </span>
                    )}
                  </div>

                  {/* Rating */}
                  <div className="flex items-center justify-between gap-2 border-t border-white/8 pt-3">
                    <span className="flex items-center gap-1.5 text-[10px] text-yellow-400">
                      <Star size={12} fill="currentColor" />
                      Rating
                    </span>

                    <select
                      value={anime.rating ?? ''}
                      onChange={(event) =>
                        updateRating(anime, event.target.value)
                      }
                      disabled={updatingId !== null}
                      aria-label={`Rating for ${anime.title}`}
                      className="w-20 rounded-md border border-white/10 bg-[#191c27] px-2 py-2 text-[10px] text-white outline-none focus:border-red-500/50 disabled:opacity-50"
                    >
                      <option value="">None</option>

                      {Array.from({ length: 10 }, (_, index) => (
                        <option key={index + 1} value={index + 1}>
                          {index + 1}/10
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => moveToWatching(anime)}
                      disabled={updatingId !== null}
                      className="flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#e50914] to-[#a5000a] px-1.5 py-2.5 text-[10px] font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                    >
                      {updatingId === anime.id ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <RotateCcw size={12} />
                      )}
                      Watching
                    </button>

                    <button
                      type="button"
                      onClick={() => removeAnime(anime)}
                      disabled={updatingId !== null}
                      title="Remove anime"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 text-gray-500 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                    </button>

                    <button
                      type="button"
                      onClick={() => openAnime(anime)}
                      title="View details"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 text-gray-500 transition hover:bg-white/5 hover:text-white"
                    >
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

      ) : (

        /* Franchise Listing */
        <>
          {/* Search */}
          <div className="flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-[#0d0f17] px-3 transition focus-within:border-red-500/40 focus-within:shadow-lg focus-within:shadow-red-950/10 sm:px-4">
            <Search size={17} className="shrink-0 text-gray-500" />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search anime or franchise..."
              className="w-full min-w-0 bg-transparent py-3.5 text-xs text-white outline-none placeholder:text-gray-600"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="shrink-0 py-2 text-[10px] font-semibold text-red-400 transition hover:text-red-300"
              >
                Clear
              </button>
            )}
          </div>

          {/* Section Heading */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">
                Your Completed Franchises
              </h2>

              <p className="mt-1 text-[10px] text-gray-500">
                Select a franchise to open its full details.
              </p>
            </div>

            <span className="shrink-0 rounded-lg border border-white/8 bg-[#0d0f17] px-3 py-2 text-[10px] font-semibold text-gray-400">
              {filteredFranchises.length} Groups
            </span>
          </div>

          {filteredFranchises.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0d0f17] p-8 text-center sm:p-12">
              <Search size={30} className="mx-auto text-gray-600" />

              <p className="mt-3 text-sm font-semibold text-gray-300">
                No completed anime found
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Try searching with another title.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {filteredFranchises.map((franchise) => {
                const stats = getFranchiseStats(franchise)

                const posters = franchise.anime
                  .filter((anime) => anime.image_url)
                  .slice(0, 3)

                return (
                  <button
                    key={franchise.id}
                    type="button"
                    onClick={() => {
                      setSelectedFranchiseId(franchise.id)
                      setMessage('')
                      setError('')
                    }}
                    className="group flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-white/8 bg-[#0d0f17] p-3 text-left transition duration-300 hover:-translate-y-1 hover:border-red-500/30 hover:shadow-xl hover:shadow-red-950/10 sm:gap-4 sm:p-4"
                  >
                    {/* Poster Collage */}
                    <div className="relative flex h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#191c27] sm:h-32 sm:w-24">
                      {posters.length === 0 ? (
                        <div className="flex h-full w-full items-center justify-center text-gray-600">
                          <Tv size={28} />
                        </div>
                      ) : posters.length === 1 ? (
                        <img
                          src={posters[0].image_url}
                          alt={franchise.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        posters.map((poster) => (
                          <div
                            key={poster.id}
                            className="h-full flex-1 overflow-hidden"
                          >
                            <img
                              src={poster.image_url}
                              alt={poster.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ))
                      )}

                      <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent px-1 pb-2 pt-6 text-center">
                        <span className="text-[9px] font-bold text-white">
                          {franchise.anime.length} Anime
                        </span>
                      </div>
                    </div>

                    {/* Franchise Information */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-red-500/20 bg-red-500/10 px-2 py-1 text-[8px] font-bold uppercase tracking-wider text-red-400 sm:text-[9px]">
                          Franchise
                        </span>

                        <span className="flex items-center gap-1 text-[9px] text-green-400">
                          <CheckCircle2 size={11} />
                          Completed
                        </span>
                      </div>

                      <h3 className="mt-2 line-clamp-2 text-xs font-bold leading-5 text-white transition group-hover:text-red-400 sm:mt-3 sm:text-sm">
                        {franchise.name}
                      </h3>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[9px] text-gray-500 sm:mt-3 sm:text-[10px]">
                        <span className="flex items-center gap-1">
                          <Tv size={11} />
                          {stats.episodes} Episodes
                        </span>

                        <span className="flex items-center gap-1">
                          <Star size={11} className="text-yellow-400" />
                          {stats.rating}
                        </span>
                      </div>

                      <p className="mt-2 text-[9px] text-gray-500 sm:mt-3 sm:text-[10px]">
                        {franchise.anime.length} completed titles
                      </p>

                      <span className="mt-2 inline-flex items-center gap-1.5 text-[9px] font-bold text-red-400 transition group-hover:gap-2.5 sm:mt-3 sm:text-[10px]">
                        View Franchise
                        <ArrowRight size={12} />
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* Animated Delete Confirmation Popup */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setDeleteTarget(null)
            }
          }}
        >
          <div className="w-full max-w-sm animate-[deletePopup_0.25s_ease-out] rounded-2xl border border-white/10 bg-[#11131d] p-5 shadow-2xl shadow-black/50 sm:p-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
              <AlertTriangle size={26} className="text-red-400" />
            </div>

            <h3 className="mt-5 text-center text-lg font-bold text-white">
              Remove Anime?
            </h3>

            <p className="mt-2 text-center text-xs leading-6 text-gray-400">
              Are you sure you want to remove{' '}
              <span className="font-semibold text-white">
                {deleteTarget.title}
              </span>{' '}
              from your collection? This action cannot be undone.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-11 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 text-xs font-semibold text-gray-300 transition hover:bg-white/10 hover:text-white"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmRemoveAnime}
                className="min-h-11 flex-1 rounded-xl bg-linear-to-r from-red-600 to-red-700 px-4 text-xs font-bold text-white transition hover:from-red-500 hover:to-red-600"
              >
                Remove Anime
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ icon, value, label, highlight = false }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/8 bg-black/20 px-3 py-3 sm:min-w-25 sm:px-4">
      <div
        className={`flex items-center gap-1.5 ${
          highlight ? 'text-yellow-400' : 'text-red-400'
        }`}
      >
        {icon}

        <span className="text-[9px] font-semibold uppercase tracking-wider text-gray-500">
          {label}
        </span>
      </div>

      <p className="mt-2 text-xl font-black tabular-nums text-white">
        {value}
      </p>
    </div>
  )
}

export default Completed
