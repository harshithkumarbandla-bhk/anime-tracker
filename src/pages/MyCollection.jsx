
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  Library,
  Plus,
  Search,
  Loader2,
  Tv,
  Trash2,
  Star,
  Heart,
  Play,
  Check,
  Film,
  X,
  SlidersHorizontal,
  Layers,
  ChevronDown,
  ChevronRight,
  Clapperboard,
} from 'lucide-react'

import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

const ANIME_STATUSES = [
  'Planning',
  'Watching',
  'Completed',
  'On Hold',
  'Dropped',
]

const FILTERS = ['All', ...ANIME_STATUSES]

function MyCollection() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [animeList, setAnimeList] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [viewMode, setViewMode] = useState('anime')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [deletingId, setDeletingId] = useState(null)
  const [deletingFranchiseId, setDeletingFranchiseId] = useState(null)
  const [deleteConfirmation, setDeleteConfirmation] = useState(null)

  const [updatingId, setUpdatingId] = useState(null)
  const [statusUpdatingId, setStatusUpdatingId] = useState(null)
  const [ratingUpdatingId, setRatingUpdatingId] = useState(null)
  const [favouriteUpdatingId, setFavouriteUpdatingId] = useState(null)

  const [episodeDrafts, setEpisodeDrafts] = useState({})
  const [expandedFranchises, setExpandedFranchises] = useState({})

  // Load only Collection anime, excluding Watchlist entries.
  useEffect(() => {
    let isActive = true

    async function loadAnime() {
      if (!user?.id) {
        if (isActive) {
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
        .eq('is_watchlist', false)
        .order('created_at', { ascending: false })

      if (!isActive) return

      if (fetchError) {
        setError(fetchError.message)
      } else {
        setAnimeList(data || [])
        setError('')
      }

      setLoading(false)
    }

    loadAnime()

    return () => {
      isActive = false
    }
  }, [user?.id])

  // Update watched episodes.
  async function updateEpisodes(anime, value) {
    if (!user?.id) return

    const total = Number(anime.total_episodes) || 0
    let watched = Number(value)

    if (!Number.isFinite(watched)) watched = 0

    watched = Math.max(0, Math.floor(watched))

    if (total > 0) {
      watched = Math.min(watched, total)
    }

    setUpdatingId(anime.id)
    setError('')

    const { error: updateError } = await supabase
      .from('anime')
      .update({ episodes_watched: watched })
      .eq('id', anime.id)
      .eq('user_id', user.id)
      .eq('is_watchlist', false)

    if (updateError) {
      setError(updateError.message)
    } else {
      setAnimeList((current) =>
        current.map((item) =>
          item.id === anime.id
            ? { ...item, episodes_watched: watched }
            : item,
        ),
      )
    }

    setUpdatingId(null)
  }

  // Update anime status.
  async function updateStatus(anime, newStatus) {
    if (!user?.id) return

    setStatusUpdatingId(anime.id)
    setError('')

    const updates = { status: newStatus }

    if (
      newStatus === 'Completed' &&
      Number(anime.total_episodes) > 0
    ) {
      updates.episodes_watched = Number(anime.total_episodes)
    }

    const { error: updateError } = await supabase
      .from('anime')
      .update(updates)
      .eq('id', anime.id)
      .eq('user_id', user.id)
      .eq('is_watchlist', false)

    if (updateError) {
      setError(updateError.message)
    } else {
      setAnimeList((current) =>
        current.map((item) =>
          item.id === anime.id
            ? { ...item, ...updates }
            : item,
        ),
      )

      if (updates.episodes_watched !== undefined) {
        setEpisodeDrafts((current) => {
          const next = { ...current }
          delete next[anime.id]
          return next
        })
      }
    }

    setStatusUpdatingId(null)
  }

  // Update rating.
  async function updateRating(animeId, rating) {
    if (!user?.id) return

    setRatingUpdatingId(animeId)
    setError('')

    const newRating = rating ? Number(rating) : null

    const { error: updateError } = await supabase
      .from('anime')
      .update({ rating: newRating })
      .eq('id', animeId)
      .eq('user_id', user.id)
      .eq('is_watchlist', false)

    if (updateError) {
      setError(updateError.message)
    } else {
      setAnimeList((current) =>
        current.map((item) =>
          item.id === animeId
            ? { ...item, rating: newRating }
            : item,
        ),
      )
    }

    setRatingUpdatingId(null)
  }

  // Toggle favourite.
  async function toggleFavourite(anime) {
    if (!user?.id) return

    setFavouriteUpdatingId(anime.id)

    const newValue = !anime.is_favourite

    const { error: updateError } = await supabase
      .from('anime')
      .update({ is_favourite: newValue })
      .eq('id', anime.id)
      .eq('user_id', user.id)
      .eq('is_watchlist', false)

    if (updateError) {
      setError(updateError.message)
    } else {
      setAnimeList((current) =>
        current.map((item) =>
          item.id === anime.id
            ? { ...item, is_favourite: newValue }
            : item,
        ),
      )
    }

    setFavouriteUpdatingId(null)
  }

  // Open confirmation popup for one anime.
  function deleteAnime(anime) {
    setDeleteConfirmation({
      type: 'anime',
      anime,
      title: 'Remove Anime?',
      message: `Are you sure you want to remove "${anime.title}" from your Collection?`,
    })
  }

  // Open confirmation popup for an entire franchise.
  function deleteFranchise(franchise) {
    if (!franchise?.anime?.length) return

    const firstAnime = franchise.anime[0]
    const franchiseId = firstAnime.franchise_id

    const allFranchiseAnime = franchiseId
      ? animeList.filter(
          (anime) => anime.franchise_id === franchiseId,
        )
      : [firstAnime]

    setDeleteConfirmation({
      type: 'franchise',
      franchise,
      anime: firstAnime,
      franchiseId,
      count: allFranchiseAnime.length,
      title: 'Remove Entire Franchise?',
      message: `This will remove all ${allFranchiseAnime.length} anime from "${franchise.name}" in your Collection. Watchlist entries will not be removed.`,
    })
  }

  // Perform deletion after confirmation.
  async function confirmDelete() {
    if (!user?.id || !deleteConfirmation) return

    const confirmation = deleteConfirmation
    setError('')

    if (confirmation.type === 'anime') {
      const animeId = confirmation.anime.id

      setDeletingId(animeId)

      const { error: deleteError } = await supabase
        .from('anime')
        .delete()
        .eq('id', animeId)
        .eq('user_id', user.id)
        .eq('is_watchlist', false)

      if (deleteError) {
        setError(deleteError.message)
      } else {
        setAnimeList((current) =>
          current.filter((item) => item.id !== animeId),
        )
      }

      setDeletingId(null)
    }

    if (confirmation.type === 'franchise') {
      const { franchise, franchiseId, anime } = confirmation

      setDeletingFranchiseId(franchise.id)

      let deleteQuery = supabase
        .from('anime')
        .delete()
        .eq('user_id', user.id)
        .eq('is_watchlist', false)

      if (franchiseId) {
        deleteQuery = deleteQuery.eq('franchise_id', franchiseId)
      } else {
        deleteQuery = deleteQuery.eq('id', anime.id)
      }

      const { error: deleteError } = await deleteQuery

      if (deleteError) {
        setError(deleteError.message)
      } else {
        setAnimeList((current) =>
          current.filter((item) =>
            franchiseId
              ? item.franchise_id !== franchiseId
              : item.id !== anime.id,
          ),
        )

        setExpandedFranchises((current) => {
          const next = { ...current }
          delete next[franchise.id]
          return next
        })
      }

      setDeletingFranchiseId(null)
    }

    setDeleteConfirmation(null)
  }

  function getProgress(anime) {
    const total = Number(anime.total_episodes) || 0
    const watched = Number(anime.episodes_watched) || 0

    if (total <= 0) return 0

    return Math.min(100, (watched / total) * 100)
  }

  function saveEpisodeDraft(anime) {
    const draft = episodeDrafts[anime.id]

    if (draft === undefined) return

    const watched = Number(anime.episodes_watched) || 0

    if (draft.trim() === '') {
      setEpisodeDrafts((current) => {
        const next = { ...current }
        delete next[anime.id]
        return next
      })
      return
    }

    const nextValue = Number(draft)

    if (!Number.isFinite(nextValue)) return

    if (Math.floor(nextValue) !== watched) {
      updateEpisodes(anime, nextValue)
    }

    setEpisodeDrafts((current) => {
      const next = { ...current }
      delete next[anime.id]
      return next
    })
  }

  // Collection statistics.
  const stats = useMemo(() => ({
    total: animeList.length,
    watching: animeList.filter((a) => a.status === 'Watching').length,
    completed: animeList.filter((a) => a.status === 'Completed').length,
    planning: animeList.filter((a) => a.status === 'Planning').length,
  }), [animeList])

  // Search and status filtering.
  const filteredAnime = useMemo(() => {
    return animeList.filter((anime) => {
      const matchesSearch = anime.title
        ?.toLowerCase()
        .includes(search.toLowerCase())

      const matchesFilter =
        filter === 'All' || anime.status === filter

      return matchesSearch && matchesFilter
    })
  }, [animeList, search, filter])

  // Group anime using their saved franchise IDs.
  const franchises = useMemo(() => {
    const groups = new Map()

    filteredAnime.forEach((anime) => {
      const key = anime.franchise_id || `individual-${anime.id}`

      if (!groups.has(key)) {
        groups.set(key, {
          id: key,
          name: anime.franchise_name || anime.title || 'Unknown Franchise',
          anime: [],
        })
      }

      groups.get(key).anime.push(anime)
    })

    return Array.from(groups.values()).sort((a, b) => {
      return a.name.localeCompare(b.name)
    })
  }, [filteredAnime])

  function toggleFranchise(franchiseId) {
    setExpandedFranchises((current) => ({
      ...current,
      [franchiseId]: !current[franchiseId],
    }))
  }

  // Reusable anime card.
  function renderAnimeCard(anime) {
    const watched = Number(anime.episodes_watched) || 0
    const total = Number(anime.total_episodes) || 0
    const progress = getProgress(anime)

    const draft =
      episodeDrafts[anime.id] !== undefined
        ? episodeDrafts[anime.id]
        : String(watched)

    return (
      <div
        key={anime.id}
        className="group min-w-0 overflow-hidden rounded-xl border border-white/8 bg-linear-to-b from-[#191919] to-[#101010] transition duration-300 hover:-translate-y-1 hover:border-red-500/35 hover:shadow-xl hover:shadow-red-950/15"
      >
        {/* Poster */}
        <div
          className="relative aspect-3/4 cursor-pointer overflow-hidden bg-[#171717]"
          onClick={() => navigate(`/anime/${anime.anilist_id}`)}
          title="View anime details"
        >
          {anime.image_url ? (
            <img
              src={anime.image_url}
              alt={anime.title}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-gray-600">
              <Tv size={32} />
            </div>
          )}

          <div className="absolute inset-0 bg-linear-to-t from-black/95 via-transparent to-black/35" />

          <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-1 text-[9px] font-semibold text-gray-200 backdrop-blur-sm">
            {anime.anime_type || 'Anime'}
          </span>

          {anime.rating && (
            <span className="absolute right-2 top-2 flex items-center gap-1 rounded bg-black/70 px-2 py-1 text-[10px] font-semibold text-yellow-400 backdrop-blur-sm">
              <Star size={10} className="fill-yellow-400" />
              {anime.rating}/10
            </span>
          )}

          <button
            onClick={(event) => {
              event.stopPropagation()
              toggleFavourite(anime)
            }}
            disabled={favouriteUpdatingId === anime.id}
            title="Toggle favourite"
            className="absolute left-2 top-2 rounded-lg border border-white/10 bg-black/60 p-2 text-white backdrop-blur-sm transition hover:bg-red-600 disabled:opacity-50"
          >
            <Heart
              size={13}
              className={
                anime.is_favourite
                  ? 'fill-red-500 text-red-500'
                  : ''
              }
            />
          </button>
        </div>

        {/* Card content */}
        <div className="space-y-3 p-2.5">
          <div className="flex items-start justify-between gap-1.5">
            <h3
              className="min-h-9 min-w-0 text-xs font-semibold leading-4 text-white"
              title={anime.title}
            >
              <span className="line-clamp-2">
                {anime.title}
              </span>
            </h3>

            <button
              onClick={() => deleteAnime(anime)}
              disabled={deletingId === anime.id}
              title="Remove anime"
              className="shrink-0 rounded-md p-1 text-gray-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
            >
              {deletingId === anime.id ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Trash2 size={13} />
              )}
            </button>
          </div>

          {/* Episode progress */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[10px]">
              <span className="text-gray-500">Progress</span>
              <span className="font-medium text-gray-300">
                {watched}/{total || '?'}
              </span>
            </div>

            <div className="h-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-linear-to-r from-red-700 to-red-400 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Episode editor */}
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`episodes-${anime.id}`}
              className="text-[10px] text-gray-500"
            >
              Watched
            </label>

            <div className="flex items-center gap-1.5">
              <input
                id={`episodes-${anime.id}`}
                type="number"
                min="0"
                max={total > 0 ? total : undefined}
                step="1"
                value={draft}
                onChange={(event) =>
                  setEpisodeDrafts((current) => ({
                    ...current,
                    [anime.id]: event.target.value,
                  }))
                }
                onBlur={() => saveEpisodeDraft(anime)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.currentTarget.blur()
                  }
                }}
                className="w-12 rounded-md border border-white/10 bg-white/5 px-1 py-1 text-center text-[11px] text-white outline-none focus:border-red-500"
              />

              {updatingId === anime.id && (
                <Loader2
                  size={12}
                  className="animate-spin text-red-400"
                />
              )}
            </div>
          </div>

          {/* Status */}
          <div className="relative">
            <select
              value={anime.status || 'Planning'}
              disabled={statusUpdatingId === anime.id}
              onChange={(event) =>
                updateStatus(anime, event.target.value)
              }
              className="w-full appearance-none rounded-md border border-white/8 bg-[#202020] px-2 py-1.5 pr-7 text-[10px] text-gray-200 outline-none transition focus:border-red-500 disabled:opacity-50"
            >
              {ANIME_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <Play
              size={10}
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rotate-90 text-gray-500"
            />
          </div>

          {/* Rating */}
          <div className="flex items-center justify-between border-t border-white/6 pt-2">
            <div className="flex items-center gap-1 text-[10px] text-gray-500">
              <Star
                size={11}
                className="fill-yellow-400 text-yellow-400"
              />
              Rating
            </div>

            <select
              value={anime.rating || ''}
              disabled={ratingUpdatingId === anime.id}
              onChange={(event) =>
                updateRating(anime.id, event.target.value)
              }
              className="max-w-18 rounded-md border border-white/8 bg-[#202020] px-1.5 py-1 text-[10px] text-gray-200 outline-none focus:border-red-500 disabled:opacity-50"
            >
              <option value="">None</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((rating) => (
                <option key={rating} value={rating}>
                  {rating}/10
                </option>
              ))}
            </select>
          </div>

          {anime.status === 'Completed' && (
            <div className="flex items-center gap-1 text-[10px] font-medium text-green-400">
              <Check size={11} />
              Completed
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="collection-page min-h-screen space-y-6 pb-10 text-white">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-red-400">
            <Library size={17} />
            <span className="text-[11px] font-bold uppercase tracking-[0.22em]">
              Your personal library
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            My Collection
          </h1>

          <p className="mt-1 text-sm text-gray-400">
            Your anime journey, all in one place.
          </p>
        </div>

        <button
          onClick={() => navigate('/explore')}
          className="inline-flex w-fit items-center gap-2 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold transition hover:bg-red-500"
        >
          <Plus size={15} />
          Add Anime
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: 'Total Anime',
            value: stats.total,
            icon: Library,
            color: 'text-white',
          },
          {
            label: 'Watching',
            value: stats.watching,
            icon: Play,
            color: 'text-red-400',
          },
          {
            label: 'Completed',
            value: stats.completed,
            icon: Check,
            color: 'text-green-400',
          },
          {
            label: 'Planning',
            value: stats.planning,
            icon: Film,
            color: 'text-blue-400',
          },
        ].map((stat) => {
          const Icon = stat.icon

          return (
            <div
              key={stat.label}
              className="rounded-xl border border-white/8 bg-linear-to-br from-white/7 to-white/2 p-3.5 transition hover:border-red-500/25"
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-gray-400">
                  {stat.label}
                </p>
                <Icon size={15} className={stat.color} />
              </div>

              <p className={`mt-2 text-2xl font-bold ${stat.color}`}>
                {stat.value}
              </p>
            </div>
          )
        })}
      </div>

      {/* Search */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your anime..."
            className="w-full rounded-lg border border-white/10 bg-white/4 py-2.5 pl-9 pr-9 text-xs text-white outline-none transition placeholder:text-gray-500 focus:border-red-500/60"
          />

          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
              title="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* View switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-white/8 bg-[#111114] p-1">
          <button
            onClick={() => setViewMode('anime')}
            className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-[11px] font-semibold transition ${
              viewMode === 'anime'
                ? 'bg-red-600 text-white shadow-lg shadow-red-950/30'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Library size={14} />
            Anime View
          </button>

          <button
            onClick={() => setViewMode('franchise')}
            className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-[11px] font-semibold transition ${
              viewMode === 'franchise'
                ? 'bg-red-600 text-white shadow-lg shadow-red-950/30'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Layers size={14} />
            Franchise View
          </button>
        </div>

        {viewMode === 'franchise' && (
          <span className="text-[10px] text-gray-500">
            {franchises.length} franchise groups
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <SlidersHorizontal
          size={15}
          className="shrink-0 text-gray-500"
        />

        {FILTERS.map((item) => (
          <button
            key={item}
            onClick={() => setFilter(item)}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-medium transition ${
              filter === item
                ? 'bg-red-600 text-white shadow-lg shadow-red-950/30'
                : 'border border-white/8 bg-white/3 text-gray-400 hover:border-white/20 hover:text-white'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          <span>{error}</span>
          <button
            onClick={() => setError('')}
            className="shrink-0 text-red-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading and collection content */}
      {loading ? (
        <div className="flex min-h-64 items-center justify-center gap-3 text-gray-400">
          <Loader2 size={20} className="animate-spin text-red-400" />
          <span className="text-xs">Loading your collection...</span>
        </div>
      ) : filteredAnime.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/2 px-4 text-center">
          <div className="mb-4 rounded-full bg-red-500/10 p-4">
            <Library size={25} className="text-red-400" />
          </div>

          <h2 className="text-base font-semibold">
            {search || filter !== 'All'
              ? 'No anime found'
              : 'Your collection is empty'}
          </h2>

          <p className="mt-2 max-w-sm text-xs text-gray-500">
            {search || filter !== 'All'
              ? 'Try changing your search or status filter.'
              : 'Explore anime and add your favourites to your collection.'}
          </p>

          {!search && filter === 'All' && (
            <button
              onClick={() => navigate('/explore')}
              className="mt-5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold transition hover:bg-red-500"
            >
              Explore Anime
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Collection heading */}
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <h2 className="text-sm font-semibold">
              {viewMode === 'anime' ? 'Your Anime' : 'Your Franchises'}
              <span className="ml-2 text-xs font-normal text-gray-500">
                {viewMode === 'anime'
                  ? `${filteredAnime.length} titles`
                  : `${franchises.length} groups`}
              </span>
            </h2>

            <span className="text-[10px] text-gray-500">
              {filter === 'All' ? 'All statuses' : filter}
            </span>
          </div>

          {/* Normal Anime View */}
          {viewMode === 'anime' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
              {filteredAnime.map((anime) => renderAnimeCard(anime))}
            </div>
          )}

          {/* Franchise View */}
          {viewMode === 'franchise' && (
            <div className="space-y-4">
              {franchises.map((franchise) => {
                const isExpanded = Boolean(
                  expandedFranchises[franchise.id],
                )

                const watchingCount = franchise.anime.filter(
                  (anime) => anime.status === 'Watching',
                ).length

                const completedCount = franchise.anime.filter(
                  (anime) => anime.status === 'Completed',
                ).length

                const totalEpisodes = franchise.anime.reduce(
                  (sum, anime) =>
                    sum + (Number(anime.total_episodes) || 0),
                  0,
                )

                const watchedEpisodes = franchise.anime.reduce(
                  (sum, anime) =>
                    sum + (Number(anime.episodes_watched) || 0),
                  0,
                )

                const overallProgress = totalEpisodes > 0
                  ? Math.min(
                      100,
                      (watchedEpisodes / totalEpisodes) * 100,
                    )
                  : 0

                const posters = franchise.anime.slice(0, 4)

                return (
                  <section
                    key={franchise.id}
                    className="overflow-hidden rounded-xl border border-white/8 bg-linear-to-br from-[#191919] to-[#101010] transition hover:border-red-500/25"
                  >
                    {/* Franchise header */}
                    <button
                      type="button"
                      onClick={() => toggleFranchise(franchise.id)}
                      className="flex w-full flex-col gap-4 p-4 text-left transition hover:bg-white/2 sm:flex-row sm:items-center"
                    >
                      {/* Poster collage */}
                      <div className="flex h-24 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-black/30">
                        {posters.length === 1 ? (
                          <img
                            src={posters[0].image_url}
                            alt={franchise.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="grid h-full w-full grid-cols-2 gap-0.5">
                            {posters.map((anime) => (
                              <div
                                key={anime.id}
                                className="overflow-hidden bg-[#242424]"
                              >
                                {anime.image_url ? (
                                  <img
                                    src={anime.image_url}
                                    alt={anime.title}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center">
                                    <Film size={14} className="text-gray-600" />
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Franchise information */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md border border-red-500/20 bg-red-500/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-red-400">
                            Franchise
                          </span>

                          <span className="text-[10px] text-gray-500">
                            {franchise.anime.length} {franchise.anime.length === 1 ? 'entry' : 'entries'}
                          </span>
                        </div>

                        <h3 className="mt-2 truncate text-base font-bold text-white sm:text-lg">
                          {franchise.name}
                        </h3>

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-gray-400">
                          <span>{watchingCount} Watching</span>
                          <span>{completedCount} Completed</span>
                          <span>{watchedEpisodes}/{totalEpisodes || '?'} Episodes</span>
                        </div>

                        {/* Overall progress */}
                        <div className="mt-3 max-w-sm">
                          <div className="mb-1 flex justify-between text-[9px] text-gray-500">
                            <span>Franchise progress</span>
                            <span>{Math.round(overallProgress)}%</span>
                          </div>

                          <div className="h-1 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-linear-to-r from-red-700 to-red-400 transition-all"
                              style={{
                                width: `${overallProgress}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Expand */}
                      <div className="flex items-center justify-end gap-2 text-gray-400">
                        <span className="text-[10px]">
                          {isExpanded ? 'Collapse' : 'View entries'}
                        </span>

                        {isExpanded ? (
                          <ChevronDown size={18} />
                        ) : (
                          <ChevronRight size={18} />
                        )}
                      </div>
                    </button>

                    {/* Expanded anime entries */}
                    {isExpanded && (
                      <div className="border-t border-white/8 bg-black/15 p-4">
                        {/* Franchise actions */}
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                            <Clapperboard size={13} />
                            Anime in this franchise
                          </div>

                          <button
                            type="button"
                            onClick={() => deleteFranchise(franchise)}
                            disabled={deletingFranchiseId === franchise.id}
                            className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[10px] font-semibold text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
                          >
                            {deletingFranchiseId === franchise.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Trash2 size={12} />
                            )}
                            Remove All
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                          {franchise.anime.map((anime) => (
                            <div
                              key={anime.id}
                              className="group min-w-0 overflow-hidden rounded-lg border border-white/8 bg-[#151515]"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(`/anime/${anime.anilist_id}`)
                                }
                                className="relative block aspect-3/4 w-full overflow-hidden bg-[#222]"
                              >
                                {anime.image_url ? (
                                  <img
                                    src={anime.image_url}
                                    alt={anime.title}
                                    loading="lazy"
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center text-gray-600">
                                    <Tv size={25} />
                                  </div>
                                )}

                                <div className="absolute inset-0 bg-linear-to-t from-black/90 to-transparent" />

                                <span className="absolute bottom-2 left-2 right-2 line-clamp-2 text-left text-[10px] font-semibold text-white">
                                  {anime.title}
                                </span>
                              </button>

                              <div className="space-y-2 p-2.5">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[9px] text-gray-500">
                                    {anime.relation_type || 'Anime'}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => deleteAnime(anime)}
                                    disabled={
                                      deletingId === anime.id ||
                                      deletingFranchiseId === franchise.id
                                    }
                                    title="Remove this anime only"
                                    className="rounded p-1 text-gray-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                                  >
                                    {deletingId === anime.id ? (
                                      <Loader2 size={12} className="animate-spin" />
                                    ) : (
                                      <Trash2 size={12} />
                                    )}
                                  </button>
                                </div>

                                <div className="flex items-center justify-between text-[9px] text-gray-400">
                                  <span>
                                    {Number(anime.episodes_watched) || 0}/
                                    {Number(anime.total_episodes) || '?'} eps
                                  </span>

                                  <span>
                                    {Math.round(getProgress(anime))}%
                                  </span>
                                </div>

                                <div className="h-1 overflow-hidden rounded-full bg-white/10">
                                  <div
                                    className="h-full rounded-full bg-red-500"
                                    style={{
                                      width: `${getProgress(anime)}%`,
                                    }}
                                  />
                                </div>

                                <div className="flex items-center justify-between gap-1">
                                  <span className="truncate text-[9px] text-gray-500">
                                    {anime.status || 'Planning'}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => navigate(`/anime/${anime.anilist_id}`)}
                                    className="text-[9px] font-semibold text-red-400 transition hover:text-red-300"
                                  >
                                    Details
                                  </button>
                                </div>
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
        </>
      )}

      {/* Animated Delete Confirmation Popup */}
      {deleteConfirmation && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!deletingId && !deletingFranchiseId) {
              setDeleteConfirmation(null)
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            className="w-full max-w-sm animate-[deletePopup_0.25s_ease-out] overflow-hidden rounded-2xl border border-red-500/20 bg-[#171717] shadow-2xl shadow-black/60"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex justify-end p-3 pb-0">
              <button
                type="button"
                onClick={() => setDeleteConfirmation(null)}
                disabled={deletingId !== null || deletingFranchiseId !== null}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                aria-label="Close confirmation"
              >
                <X size={18} />
              </button>
            </div>

            <div className="px-6 pb-6 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10">
                <Trash2 size={27} className="text-red-400" />
              </div>

              <h2
                id="delete-dialog-title"
                className="text-lg font-bold text-white"
              >
                {deleteConfirmation.title}
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-400">
                {deleteConfirmation.message}
              </p>

              <p className="mt-3 text-[11px] text-red-400">
                This action cannot be undone.
              </p>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmation(null)}
                  disabled={deletingId !== null || deletingFranchiseId !== null}
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={deletingId !== null || deletingFranchiseId !== null}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingId !== null || deletingFranchiseId !== null ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Trash2 size={15} />
                  )}
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyCollection
