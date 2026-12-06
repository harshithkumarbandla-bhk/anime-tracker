
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  Bookmark,
  Search,
  Play,
  Trash2,
  Tv,
  Loader2,
  ArrowRight,
  Plus,
  X,
  ChevronDown,
  ChevronRight,
  Film,
  Layers3,
} from 'lucide-react'

import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

function Watchlist() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [animeList, setAnimeList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [expanded, setExpanded] = useState({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function fetchWatchlist() {
      if (!user?.id) {
        setAnimeList([])
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      const { data, error: fetchError } = await supabase
        .from('anime')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'Planning')
        .order('created_at', { ascending: false })

      if (!active) return

      if (fetchError) {
        setError(fetchError.message)
      } else {
        setAnimeList(data || [])
      }

      setLoading(false)
    }

    fetchWatchlist()

    return () => {
      active = false
    }
  }, [user?.id])

  async function startWatching(anime) {
    if (!user?.id || updatingId !== null) return

    setUpdatingId(anime.id)
    setError('')
    setMessage('')

    const { error: updateError } = await supabase
      .from('anime')
      .update({ status: 'Watching' })
      .eq('id', anime.id)
      .eq('user_id', user.id)

    if (updateError) {
      setError(updateError.message)
    } else {
      setAnimeList((previous) =>
        previous.filter((item) => item.id !== anime.id),
      )
      setMessage(`${anime.title} moved to Watching.`)
    }

    setUpdatingId(null)
  }

  async function removeAnime(anime) {
    if (!user?.id || updatingId !== null) return

    const confirmed = window.confirm(
      `Remove ${anime.title} from your collection?`,
    )

    if (!confirmed) return

    setUpdatingId(anime.id)
    setError('')
    setMessage('')

    const { error: deleteError } = await supabase
      .from('anime')
      .delete()
      .eq('id', anime.id)
      .eq('user_id', user.id)

    if (deleteError) {
      setError(deleteError.message)
    } else {
      setAnimeList((previous) =>
        previous.filter((item) => item.id !== anime.id),
      )
      setMessage(`${anime.title} removed from your collection.`)
    }

    setUpdatingId(null)
  }

  function toggleFranchise(key) {
    setExpanded((previous) => ({
      ...previous,
      [key]: !previous[key],
    }))
  }

  const franchiseMap = new Map()

  animeList.forEach((anime) => {
    const key = anime.franchise_id || `individual-${anime.id}`

    if (!franchiseMap.has(key)) {
      franchiseMap.set(key, {
        key,
        title: anime.franchise_name || anime.title,
        anime: [],
      })
    }

    franchiseMap.get(key).anime.push(anime)
  })

  const franchises = Array.from(franchiseMap.values())

  const filteredFranchises = franchises.filter((group) => {
    const query = search.trim().toLowerCase()

    if (!query) return true

    return (
      group.title.toLowerCase().includes(query) ||
      group.anime.some((anime) =>
        anime.title?.toLowerCase().includes(query),
      )
    )
  })

  const relationOrder = {
    MAIN: 0,
    PREQUEL: 1,
    SEQUEL: 2,
    PARENT: 3,
    SIDE_STORY: 4,
    ALTERNATIVE: 5,
    SPIN_OFF: 6,
    SUMMARY: 7,
    CHARACTER: 8,
    OTHER: 9,
  }

  return (
    <div className="watchlist-page min-h-screen space-y-7 pb-12 text-white">

      {/* Cinematic Header */}
      <section className="watchlist-surface relative isolate overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f17] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-28 -z-10 h-80 w-80 rounded-full bg-red-600/15 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 -z-10 h-64 w-64 rounded-full bg-red-900/20 blur-[90px]" />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="mb-4 flex items-center gap-2 text-[#ff4b55]">
              <Bookmark size={18} />
              <span className="text-xs font-bold uppercase tracking-[0.22em]">
                Your anime library
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              My <span className="text-[#e50914]">Watchlist</span>
            </h1>

            <p className="mt-3 max-w-md text-sm leading-6 text-gray-400">
              Your next anime adventures, all organised in one place.
              Pick up where your next journey begins.
            </p>

            <button
              onClick={() => navigate('/explore')}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#e50914] px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#c90711]"
            >
              <Plus size={17} />
              Discover Anime
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:w-64">
            <div className="watchlist-inner rounded-xl border border-white/10 bg-black/30 p-4 backdrop-blur-md">
              <Bookmark size={19} className="mb-3 text-[#e50914]" />
              <p className="text-3xl font-bold tabular-nums">
                {animeList.length}
              </p>
              <p className="mt-1 text-xs text-gray-500">Total Anime</p>
            </div>

            <div className="watchlist-inner rounded-xl border border-white/10 bg-black/30 p-4 backdrop-blur-md">
              <Layers3 size={19} className="mb-3 text-[#e50914]" />
              <p className="text-3xl font-bold tabular-nums">
                {franchises.length}
              </p>
              <p className="mt-1 text-xs text-gray-500">Franchises</p>
            </div>
          </div>
        </div>
      </section>

      {/* Messages */}
      {message && (
        <div className="flex items-center justify-between rounded-lg border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-400">
          {message}
          <button onClick={() => setMessage('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
          <button onClick={() => setError('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* Search */}
      {!loading && animeList.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold">
                Your <span className="text-[#e50914]">Collection</span>
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Manage your planned anime and franchises.
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search anime or franchise..."
                className="watchlist-input w-full rounded-lg border border-white/10 bg-[#191c27] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-[#e50914]"
              />
            </div>
          </div>
        </section>
      )}

      {/* Loading and Content */}
      {loading ? (
        <div className="flex min-h-64 items-center justify-center gap-3 text-gray-400">
          <Loader2 size={22} className="animate-spin text-[#e50914]" />
          <span className="text-sm">Loading your watchlist...</span>
        </div>
      ) : animeList.length === 0 ? (
        <div className="watchlist-surface flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#0d0f17] px-5 text-center">
          <div className="mb-5 rounded-2xl border border-red-500/20 bg-red-500/10 p-5">
            <Bookmark size={32} className="text-[#e50914]" />
          </div>

          <h2 className="text-xl font-bold">Your Watchlist is Empty</h2>

          <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
            Discover anime and add them to your collection.
            Your planned anime will appear here.
          </p>

          <button
            onClick={() => navigate('/explore')}
            className="mt-6 flex items-center gap-2 rounded-lg bg-[#e50914] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#c90711]"
          >
            <Plus size={16} />
            Explore Anime
          </button>
        </div>
      ) : filteredFranchises.length === 0 ? (
        <div className="watchlist-surface flex min-h-52 flex-col items-center justify-center rounded-xl border border-white/10 bg-[#0d0f17] p-8 text-center">
          <Search size={28} className="text-gray-500" />
          <p className="mt-3 text-sm text-gray-400">
            No anime matches your search.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredFranchises.map((group) => {
            const isExpanded = expanded[group.key] !== false

            const sortedAnime = [...group.anime].sort((a, b) => {
              return (
                (relationOrder[a.relation_type] ?? 10) -
                (relationOrder[b.relation_type] ?? 10)
              )
            })

            const firstAnime = sortedAnime[0]

            return (
              <section
                key={group.key}
                className="watchlist-surface overflow-hidden rounded-xl border border-white/10 bg-[#0d0f17] transition duration-300 hover:border-red-500/30"
              >
                {/* Franchise Header */}
                <div className="relative">
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-red-950/30 via-transparent to-transparent" />

                  <div className="relative flex items-center gap-4 p-4 sm:p-5">
                    <button
                      type="button"
                      onClick={() => navigate(`/anime/${firstAnime.anilist_id}`)}
                      className="group relative h-24 w-17 shrink-0 overflow-hidden rounded-lg bg-[#191c27] sm:h-28 sm:w-20"
                    >
                      {firstAnime.image_url ? (
                        <img
                          src={firstAnime.image_url}
                          alt={group.title}
                          loading="lazy"
                          className="h-full w-full object-cover brightness-100 opacity-100 transition duration-500 group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Tv className="text-gray-500" />
                        </div>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#e50914]/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#ff4b55]">
                          Franchise
                        </span>

                        <span className="text-[11px] text-gray-500">
                          {group.anime.length} titles
                        </span>
                      </div>

                      <h3 className="truncate text-lg font-bold sm:text-xl">
                        {group.title}
                      </h3>

                      <p className="mt-1 text-xs text-gray-500">
                        {group.anime.length} anime in your watchlist
                      </p>

                      <div className="mt-3 h-1 w-full max-w-48 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full w-full rounded-full bg-[#e50914]" />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleFranchise(group.key)}
                      className="watchlist-inner flex shrink-0 items-center gap-2 rounded-lg border border-white/10 bg-[#191c27] px-3 py-2.5 text-xs font-semibold text-gray-300 transition hover:border-red-500/40 hover:text-white"
                    >
                      <span className="hidden sm:inline">
                        {isExpanded ? 'Collapse' : 'Expand'}
                      </span>
                      {isExpanded ? (
                        <ChevronDown size={17} />
                      ) : (
                        <ChevronRight size={17} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Anime Entries */}
                {isExpanded && (
                  <div className="watchlist-entries border-t border-white/8 bg-[#08090d]/60 p-3 sm:p-4">
                    <div className="mb-3 flex items-center justify-between px-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                        Franchise Entries
                      </p>
                      <span className="text-[11px] text-gray-600">
                        Watchlist
                      </span>
                    </div>

                    <div className="space-y-2">
                      {sortedAnime.map((anime, index) => (
                        <div
                          key={anime.id}
                          className="watchlist-entry group flex items-center gap-3 rounded-lg border border-white/5 bg-[#191c27]/70 p-3 transition hover:border-red-500/30 hover:bg-[#191c27]"
                        >
                          <span className="hidden w-5 shrink-0 text-center text-xs font-bold text-gray-600 sm:block">
                            {String(index + 1).padStart(2, '0')}
                          </span>

                          <button
                            type="button"
                            onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                            className="h-16 w-12 shrink-0 overflow-hidden rounded-md bg-[#252a36]"
                          >
                            {anime.image_url ? (
                              <img
                                src={anime.image_url}
                                alt={anime.title}
                                loading="lazy"
                                className="h-full w-full object-cover brightness-100 opacity-100 transition duration-300 group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center">
                                <Tv size={17} className="text-gray-500" />
                              </div>
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                              className="line-clamp-2 text-left text-sm font-semibold text-gray-100 transition hover:text-[#ff4b55]"
                            >
                              {anime.title}
                            </button>

                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span className="flex items-center gap-1 text-[10px] text-gray-500">
                                <Tv size={11} />
                                {anime.total_episodes || '?'} Episodes
                              </span>

                              {anime.anime_type && (
                                <span className="flex items-center gap-1 text-[10px] text-gray-500">
                                  <Film size={11} />
                                  {anime.anime_type}
                                </span>
                              )}

                              {anime.relation_type && (
                                <span className="rounded bg-white/5 px-1.5 py-0.5 text-[9px] text-gray-400">
                                  {anime.relation_type.replaceAll('_', ' ')}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              onClick={() => startWatching(anime)}
                              disabled={updatingId !== null}
                              className="flex items-center gap-1.5 rounded-md bg-[#e50914] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#c90711] disabled:opacity-50"
                              title="Start watching"
                            >
                              {updatingId === anime.id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Play size={13} fill="currentColor" />
                              )}
                              <span className="hidden sm:inline">Start</span>
                            </button>

                            <button
                              onClick={() => removeAnime(anime)}
                              disabled={updatingId !== null}
                              className="rounded-md border border-white/10 p-2 text-gray-500 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                              title="Remove anime"
                            >
                              <Trash2 size={14} />
                            </button>

                            <button
                              onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                              className="hidden rounded-md border border-white/10 p-2 text-gray-500 transition hover:bg-white/10 hover:text-white sm:block"
                              title="View details"
                            >
                              <ArrowRight size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}

      {/* Footer */}
      {!loading && animeList.length > 0 && (
        <div className="watchlist-surface flex items-center gap-3 rounded-xl border border-white/5 bg-[#0d0f17] px-4 py-4">
          <div className="rounded-lg bg-red-500/10 p-2">
            <Layers3 size={17} className="text-[#e50914]" />
          </div>
          <p className="text-xs leading-5 text-gray-500">
            Your anime are organised using their saved franchise information.
            Start an anime whenever you're ready.
          </p>
        </div>
      )}
    </div>
  )
}

export default Watchlist
