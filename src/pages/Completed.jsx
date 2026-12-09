
import { useEffect, useMemo, useState } from 'react'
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
  RefreshCw,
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
  const [retryCount, setRetryCount] = useState(0)

  // Fetch completed anime.
  useEffect(() => {
    let active = true

    async function fetchCompleted() {
      if (!user?.id) return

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
        setError('Unable to load your completed anime. Please try again.')
      } else {
        setAnimeList(data || [])
        setError('')
      }

      setLoading(false)
    }

    fetchCompleted()

    return () => {
      active = false
    }
  }, [user?.id, retryCount])

  // Group anime into franchises.
  const franchises = useMemo(() => {
    const groups = {}

    animeList.forEach((anime) => {
      const normalizedName = anime.franchise_name?.trim().toLowerCase()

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
  }, [animeList])

  const filteredFranchises = useMemo(() => {
    const query = search.toLowerCase().trim()

    if (!query) return franchises

    return franchises.filter((franchise) =>
      franchise.name?.toLowerCase().includes(query) ||
      franchise.anime.some((anime) =>
        anime.title?.toLowerCase().includes(query),
      ),
    )
  }, [franchises, search])

  const selectedFranchise = franchises.find(
    (franchise) => franchise.id === selectedFranchiseId,
  )

  const averageRating = animeList.length
    ? (
        animeList.reduce(
          (total, anime) => total + (Number(anime.rating) || 0),
          0,
        ) / animeList.length
      ).toFixed(1)
    : '0.0'

  const totalEpisodes = animeList.reduce(
    (total, anime) => total + (Number(anime.total_episodes) || 0),
    0,
  )

  function getFranchiseStats(franchise) {
    const episodes = franchise.anime.reduce(
      (total, anime) => total + (Number(anime.total_episodes) || 0),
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
      setError('Unable to update rating. Please try again.')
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
      setError('Unable to update anime status. Please try again.')
    } else {
      setAnimeList((previous) =>
        previous.filter((item) => item.id !== anime.id),
      )

      setMessage(`${anime.title} moved back to Watching.`)

      if (selectedFranchise?.anime.length === 1) {
        setSelectedFranchiseId(null)
      }
    }

    setUpdatingId(null)
  }

  function removeAnime(anime) {
    setDeleteTarget(anime)
  }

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
      setError('Unable to remove anime. Please try again.')
    } else {
      setAnimeList((previous) =>
        previous.filter((item) => item.id !== anime.id),
      )

      setMessage(`${anime.title} removed from your collection.`)

      if (selectedFranchise?.anime.length === 1) {
        setSelectedFranchiseId(null)
      }
    }

    setUpdatingId(null)
  }

  function openAnime(anime) {
    if (anime.anilist_id) {
      navigate(`/anime/${anime.anilist_id}`)
    }
  }

  function retryFetch() {
    setLoading(true)
    setError('')
    setRetryCount((count) => count + 1)
  }

  return (
    <div className="completed-page min-h-full space-y-5 pb-10 sm:space-y-7">
      <style>{`
        .completed-page {
          --completed-bg: #0d0f17;
          --completed-card: #11141e;
          --completed-raised: #191c27;
          --completed-border: rgba(255,255,255,.09);
          --completed-text: #f9fafb;
          --completed-muted: #9ca3af;
          --completed-subtle: #6b7280;
          --completed-input: #191c27;
          --completed-shadow: 0 18px 45px rgba(0,0,0,.18);
        }

        html[data-theme="light"] .completed-page {
          --completed-bg: #ffffff;
          --completed-card: #ffffff;
          --completed-raised: #f3f4f6;
          --completed-border: rgba(15,23,42,.12);
          --completed-text: #171923;
          --completed-muted: #4b5563;
          --completed-subtle: #6b7280;
          --completed-input: #f3f4f6;
          --completed-shadow: 0 14px 35px rgba(15,23,42,.07);
        }

        html[data-theme="red"] .completed-page {
          --completed-bg: #1b0b10;
          --completed-card: #240d14;
          --completed-raised: #32111a;
          --completed-border: rgba(255,120,135,.16);
          --completed-text: #fff5f5;
          --completed-muted: #d1aeb4;
          --completed-subtle: #aa858d;
          --completed-input: #32111a;
          --completed-shadow: 0 18px 45px rgba(0,0,0,.2);
        }

        .completed-page [class*="bg-[#0d0f17]"],
        .completed-page [class*="bg-[#11131d]"] {
          background: var(--completed-bg) !important;
        }

        .completed-page [class*="bg-[#191c27]"] {
          background: var(--completed-raised) !important;
        }

        .completed-page [class*="border-white/"] {
          border-color: var(--completed-border) !important;
        }

        .completed-page .text-white {
          color: var(--completed-text) !important;
        }

        .completed-page .text-gray-300 {
          color: var(--completed-muted) !important;
        }

        .completed-page .text-gray-400,
        .completed-page .text-gray-500 {
          color: var(--completed-muted) !important;
        }

        .completed-page .text-gray-600 {
          color: var(--completed-subtle) !important;
        }

        .completed-page input,
        .completed-page select {
          color: var(--completed-text);
        }

        .completed-page select {
          background-color: var(--completed-input) !important;
          border-color: var(--completed-border) !important;
        }

        .completed-page select option {
          background: var(--completed-bg);
          color: var(--completed-text);
        }

        .completed-page .completed-surface {
          background: var(--completed-bg);
          border: 1px solid var(--completed-border);
          box-shadow: var(--completed-shadow);
        }

        .completed-page .completed-card {
          background: var(--completed-card);
          border: 1px solid var(--completed-border);
        }

        .completed-page .completed-raised {
          background: var(--completed-raised);
        }

        .completed-page .completed-input {
          background: var(--completed-input);
          color: var(--completed-text);
          border-color: var(--completed-border);
        }

        @keyframes completedShimmer {
          0% { background-position: 150% 0; }
          100% { background-position: -150% 0; }
        }

        .completed-page .completed-skeleton {
          background: linear-gradient(
            100deg,
            var(--completed-raised) 20%,
            rgba(150,150,150,.16) 40%,
            var(--completed-raised) 60%
          );
          background-size: 200% 100%;
          animation: completedShimmer 1.5s ease-in-out infinite;
        }

        @keyframes completedPopup {
          from {
            opacity: 0;
            transform: translateY(12px) scale(.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .completed-page .completed-popup {
          animation: completedPopup .22s ease-out;
        }

        @media (prefers-reduced-motion: reduce) {
          .completed-page .completed-skeleton {
            animation: none;
          }
          .completed-page .completed-popup {
            animation: none;
          }
        }
      `}</style>

      {/* IMPORTANT: Show only skeletons while loading.
          The normal header and counts are hidden until loading finishes. */}
      {loading ? (
        <CompletedSkeleton />
      ) : (
        <>
          {/* Header */}
          <section className="completed-surface relative isolate overflow-hidden rounded-2xl p-4 sm:p-7">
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

          {/* Success Message */}
          {message && (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-green-500/20 bg-green-500/8 px-4 py-3 text-xs text-green-500">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} />
                {message}
              </span>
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

          {/* Error Message */}
          {error && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-400">
              <span className="flex items-center gap-2">
                <AlertTriangle size={15} />
                {error}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={retryFetch}
                  className="inline-flex items-center gap-1.5 font-bold text-red-400 transition hover:text-red-300"
                >
                  <RefreshCw size={12} />
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => setError('')}
                  aria-label="Dismiss error"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          )}

          {error && animeList.length === 0 ? (
            <div className="completed-surface rounded-2xl px-5 py-14 text-center sm:px-6 sm:py-16">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
                <AlertTriangle size={28} className="text-red-400" />
              </div>
              <h2 className="mt-5 text-lg font-bold text-white">
                Couldn’t Load Completed Anime
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-gray-400">
                Something went wrong while loading your collection.
              </p>
              <button
                type="button"
                onClick={retryFetch}
                className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-red-500"
              >
                <RefreshCw size={14} />
                Try Again
              </button>
            </div>
          ) : animeList.length === 0 ? (
            /* Empty State */
            <div className="completed-surface rounded-2xl px-5 py-14 text-center sm:px-6 sm:py-16">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 shadow-lg shadow-red-950/20">
                <Trophy size={30} className="text-red-400" />
              </div>
              <h2 className="mt-5 text-lg font-bold text-white">
                No Completed Anime Yet
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-gray-400 sm:text-sm">
                Anime you finish will appear here when you change their status to
                Completed.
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
                className="completed-card inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-gray-300 transition hover:border-red-500/40 hover:text-red-400"
              >
                <ArrowLeft size={15} />
                Back to Completed Franchises
              </button>

              {/* Franchise Banner */}
              <div className="completed-surface relative overflow-hidden rounded-2xl p-4 sm:p-7">
                <div className="absolute -right-16 -top-20 h-64 w-64 bg-red-600/10 blur-3xl" />

                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
                  <div className="completed-raised flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10">
                    {selectedFranchise.anime[0]?.image_url ? (
                      <img
                        src={selectedFranchise.anime[0].image_url}
                        alt={selectedFranchise.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Tv size={30} className="text-gray-500" />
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
                      <span className="flex items-center gap-1.5 text-green-500">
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
                <span className="completed-card rounded-lg px-3 py-2 text-[10px] font-semibold text-gray-400">
                  {selectedFranchise.anime.length} Titles
                </span>
              </div>

              {/* Anime Poster Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-5">
                {selectedFranchise.anime.map((anime) => (
                  <AnimePosterCard
                    key={anime.id}
                    anime={anime}
                    updatingId={updatingId}
                    onOpen={openAnime}
                    onRating={updateRating}
                    onWatching={moveToWatching}
                    onRemove={removeAnime}
                  />
                ))}
              </div>
            </section>
          ) : (
            /* Franchise Listing */
            <>
              {/* Search */}
              <div className="completed-card flex min-w-0 items-center gap-3 rounded-xl px-3 transition focus-within:border-red-500/40 focus-within:shadow-lg focus-within:shadow-red-950/10 sm:px-4">
                <Search size={17} className="shrink-0 text-gray-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search anime or franchise..."
                  className="w-full min-w-0 bg-transparent py-3.5 text-xs text-white outline-none placeholder:text-gray-500"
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
                <span className="completed-card shrink-0 rounded-lg px-3 py-2 text-[10px] font-semibold text-gray-400">
                  {filteredFranchises.length} Groups
                </span>
              </div>

              {filteredFranchises.length === 0 ? (
                <div className="completed-surface rounded-2xl p-8 text-center sm:p-12">
                  <Search size={30} className="mx-auto text-gray-500" />
                  <p className="mt-3 text-sm font-semibold text-white">
                    No completed anime found
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Try searching with another title.
                  </p>
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="mt-4 text-xs font-bold text-red-400 hover:text-red-300"
                    >
                      Clear Search
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredFranchises.map((franchise) => {
                    const stats = getFranchiseStats(franchise)

                    const mainAnime =
                      franchise.anime.find(
                        (anime) => anime.relation_type === 'MAIN',
                      ) || franchise.anime[0]

                    const poster = mainAnime?.image_url

                    return (
                      <button
                        key={franchise.id}
                        type="button"
                        onClick={() => {
                          setSelectedFranchiseId(franchise.id)
                          setMessage('')
                          setError('')
                        }}
                        className="completed-card group flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-2xl p-3 text-left transition duration-300 hover:-translate-y-1 hover:border-red-500/30 hover:shadow-xl hover:shadow-red-950/10 sm:gap-4 sm:p-4"
                      >
                        {/* Single Main Anime Poster */}
                        <div className="completed-raised relative flex h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-white/10 sm:h-32 sm:w-24">
                          {poster ? (
                            <img
                              src={poster}
                              alt={mainAnime?.title || franchise.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-gray-500">
                              <Tv size={28} />
                            </div>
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
                            <span className="flex items-center gap-1 text-[9px] text-green-500">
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

          {/* Delete Confirmation */}
          {deleteTarget && (
            <div
              className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  setDeleteTarget(null)
                }
              }}
            >
              <div className="completed-popup w-full max-w-sm rounded-2xl border border-white/10 bg-[#11131d] p-5 shadow-2xl shadow-black/50 sm:p-6">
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
                    disabled={updatingId !== null}
                    className="min-h-11 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 text-xs font-semibold text-gray-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={confirmRemoveAnime}
                    disabled={updatingId !== null}
                    className="min-h-11 flex-1 rounded-xl bg-linear-to-r from-red-600 to-red-700 px-4 text-xs font-bold text-white transition hover:from-red-500 hover:to-red-600 disabled:opacity-50"
                  >
                    {updatingId === deleteTarget.id ? (
                      <Loader2 size={14} className="mx-auto animate-spin" />
                    ) : (
                      'Remove Anime'
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function AnimePosterCard({
  anime,
  updatingId,
  onOpen,
  onRating,
  onWatching,
  onRemove,
}) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <div className="completed-card group min-w-0 overflow-hidden rounded-xl transition duration-300 hover:-translate-y-1 hover:border-red-500/30 hover:shadow-xl hover:shadow-red-950/10">
      <button
        type="button"
        onClick={() => onOpen(anime)}
        className="completed-raised relative block aspect-3/4 w-full overflow-hidden"
      >
        {anime.image_url && !imageFailed ? (
          <img
            src={anime.image_url}
            alt={anime.title}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Tv size={30} className="text-gray-500" />
          </div>
        )}

        <div className="absolute inset-0 bg-linear-to-t from-black/90 via-transparent to-transparent" />

        <span className="absolute bottom-2 left-2 max-w-[60%] truncate rounded-md border border-white/10 bg-black/60 px-2 py-1 text-[9px] font-semibold text-white sm:bottom-3 sm:left-3 sm:px-2.5">
          {anime.anime_type || 'Anime'}
        </span>

        <span className="absolute right-2 top-2 flex items-center gap-1 rounded-md border border-green-500/20 bg-black/70 px-2 py-1 text-[8px] font-bold text-green-400 sm:right-3 sm:top-3 sm:text-[9px]">
          <CheckCircle2 size={10} />
          Completed
        </span>
      </button>

      <div className="space-y-3 p-2.5 sm:p-3">
        <button
          type="button"
          onClick={() => onOpen(anime)}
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
            <span className="truncate text-gray-500">
              {anime.relation_type.replaceAll('_', ' ')}
            </span>
          )}
        </div>

        {/* Rating */}
        <div className="flex items-center justify-between gap-2 border-t border-white/8 pt-3">
          <span className="flex items-center gap-1.5 text-[10px] text-yellow-500">
            <Star size={12} fill="currentColor" />
            Rating
          </span>

          <select
            value={anime.rating ?? ''}
            onChange={(event) => onRating(anime, event.target.value)}
            disabled={updatingId !== null}
            aria-label={`Rating for ${anime.title}`}
            className="completed-input w-20 rounded-md border px-2 py-2 text-[10px] outline-none focus:border-red-500/50 disabled:opacity-50"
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
            onClick={() => onWatching(anime)}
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
            onClick={() => onRemove(anime)}
            disabled={updatingId !== null}
            title="Remove anime"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 text-gray-500 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
          >
            <Trash2 size={13} />
          </button>

          <button
            type="button"
            onClick={() => onOpen(anime)}
            title="View details"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 text-gray-500 transition hover:bg-white/5 hover:text-red-400"
          >
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  )
}

function CompletedSkeleton() {
  return (
    <div className="space-y-5">
      {/* Header and statistics skeleton */}
      <div className="completed-surface rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 space-y-3">
            <div className="completed-skeleton h-4 w-32 rounded" />
            <div className="completed-skeleton h-8 w-56 max-w-full rounded-lg" />
            <div className="completed-skeleton h-4 w-full max-w-sm rounded" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div
                key={index}
                className="completed-card min-w-0 rounded-xl p-3 sm:w-28"
              >
                <div className="completed-skeleton h-3 w-16 rounded" />
                <div className="completed-skeleton mt-3 h-7 w-10 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Search skeleton */}
      <div className="completed-skeleton h-12 w-full rounded-xl" />

      {/* Franchise heading and count skeleton */}
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="completed-skeleton h-4 w-40 rounded" />
          <div className="completed-skeleton h-3 w-52 max-w-full rounded" />
        </div>
        <div className="completed-skeleton h-8 w-20 rounded-lg" />
      </div>

      {/* Franchise cards skeleton */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="completed-card flex items-center gap-3 rounded-2xl p-3 sm:gap-4 sm:p-4"
          >
            <div className="completed-skeleton h-28 w-20 shrink-0 rounded-xl sm:h-32 sm:w-24" />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="completed-skeleton h-4 w-20 rounded" />
              <div className="completed-skeleton h-4 w-4/5 rounded" />
              <div className="completed-skeleton h-3 w-2/3 rounded" />
              <div className="completed-skeleton h-3 w-1/2 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function StatCard({ icon, value, label, highlight = false }) {
  return (
    <div className="completed-card min-w-0 rounded-xl px-3 py-3 sm:min-w-25 sm:px-4">
      <div
        className={`flex items-center gap-1.5 ${
          highlight ? 'text-yellow-500' : 'text-red-400'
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
