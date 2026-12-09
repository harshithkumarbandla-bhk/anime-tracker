
import { useEffect, useMemo, useState } from 'react'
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
  FolderOpen,
  Check,
} from 'lucide-react'

import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

const ANILIST_API = 'https://graphql.anilist.co'

const ANILIST_SEARCH_QUERY = `
  query ($search: String) {
    Page(perPage: 15) {
      media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
        id
        title {
          romaji
          english
          native
        }
        coverImage {
          large
          medium
        }
        format
        episodes
        status
        startDate {
          year
        }
      }
    }
  }
`

function getManualFranchiseId(name, fallbackId) {
  const normalizedName = name?.trim().toLowerCase()

  if (normalizedName) {
    return `manual-name-${encodeURIComponent(normalizedName)}`
  }

  return `manual-${fallbackId}`
}

/* --------------------------------------------------
   FULL-PAGE SHIMMER SKELETON
-------------------------------------------------- */

function WatchlistSkeleton() {
  return (
    <div
      className="watchlist-skeleton min-h-screen space-y-7 pb-12"
      aria-label="Loading Watchlist"
      aria-busy="true"
    >
      <style>{`
        .watchlist-skeleton {
          --ws-base: #191c27;
          --ws-highlight: rgba(255,255,255,.11);
          --ws-border: rgba(255,255,255,.08);
          --ws-surface: #0d0f17;
          --ws-raised: #08090d;
        }

        html[data-theme="light"] .watchlist-skeleton {
          --ws-base: #e5e7eb;
          --ws-highlight: rgba(255,255,255,.9);
          --ws-border: rgba(15,23,42,.09);
          --ws-surface: #ffffff;
          --ws-raised: #f3f4f6;
        }

        html[data-theme="red"] .watchlist-skeleton {
          --ws-base: #351b20;
          --ws-highlight: rgba(255,110,120,.15);
          --ws-border: rgba(255,90,100,.15);
          --ws-surface: #190e12;
          --ws-raised: #10090c;
        }

        .watchlist-skeleton .ws-shimmer {
          position: relative;
          overflow: hidden;
          background: var(--ws-base);
          border-radius: 7px;
        }

        .watchlist-skeleton .ws-shimmer::after {
          content: "";
          position: absolute;
          inset: 0;
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent 0%,
            var(--ws-highlight) 50%,
            transparent 100%
          );
          animation: watchlistShimmer 1.45s ease-in-out infinite;
        }

        @keyframes watchlistShimmer {
          100% {
            transform: translateX(100%);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .watchlist-skeleton .ws-shimmer::after {
            animation: none;
          }
        }
      `}</style>

      {/* Header skeleton */}
      <section
        className="relative overflow-hidden rounded-2xl border p-6 sm:p-8"
        style={{
          background: 'var(--ws-surface)',
          borderColor: 'var(--ws-border)',
        }}
      >
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1 space-y-4">
            <div className="ws-shimmer h-3 w-36" />
            <div className="ws-shimmer h-9 w-64 max-w-full sm:h-11" />

            <div className="space-y-2">
              <div className="ws-shimmer h-3 w-full max-w-md" />
              <div className="ws-shimmer h-3 w-4/5 max-w-sm" />
            </div>

            <div className="ws-shimmer mt-3 h-11 w-36 rounded-lg" />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:w-64">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="rounded-xl border p-4"
                style={{
                  background: 'var(--ws-raised)',
                  borderColor: 'var(--ws-border)',
                }}
              >
                <div className="ws-shimmer mb-4 h-5 w-5 rounded-md" />
                <div className="ws-shimmer h-9 w-12" />
                <div className="ws-shimmer mt-2 h-3 w-20" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Search and actions skeleton */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="ws-shimmer h-6 w-40" />
            <div className="ws-shimmer h-3 w-56" />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="ws-shimmer h-11 w-full rounded-lg sm:w-64" />
            <div className="ws-shimmer h-11 w-full rounded-lg sm:w-40" />
          </div>
        </div>
      </section>

      {/* Collapsed franchise skeletons */}
      {[1, 2, 3].map((franchise) => (
        <section
          key={franchise}
          className="overflow-hidden rounded-xl border"
          style={{
            background: 'var(--ws-surface)',
            borderColor: 'var(--ws-border)',
          }}
        >
          <div className="flex items-center gap-3 p-4 sm:gap-4 sm:p-5">
            <div className="ws-shimmer h-24 w-17 shrink-0 rounded-lg sm:h-28 sm:w-20" />

            <div className="min-w-0 flex-1 space-y-3">
              <div className="ws-shimmer h-3 w-24" />
              <div className="ws-shimmer h-5 w-3/4 max-w-xs" />
              <div className="ws-shimmer h-3 w-32" />
              <div className="ws-shimmer h-1 w-40 max-w-full rounded-full" />
            </div>

            <div className="flex shrink-0 flex-col items-end gap-2">
              <div className="ws-shimmer h-8 w-20 rounded-lg sm:w-32" />
              <div className="ws-shimmer h-8 w-20 rounded-lg" />
            </div>
          </div>
        </section>
      ))}
    </div>
  )
}

/* --------------------------------------------------
   WATCHLIST PAGE
-------------------------------------------------- */

function Watchlist() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [animeList, setAnimeList] = useState([])
  const [savedAnimeIds, setSavedAnimeIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [updatingId, setUpdatingId] = useState(null)
  const [deletingFranchiseId, setDeletingFranchiseId] = useState(null)

  // Every franchise starts collapsed.
  const [expanded, setExpanded] = useState({})

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [deleteConfirmation, setDeleteConfirmation] = useState(null)

  const [franchiseModal, setFranchiseModal] = useState(null)
  const [newFranchiseName, setNewFranchiseName] = useState('')
  const [animeSearch, setAnimeSearch] = useState('')
  const [animeSearchResults, setAnimeSearchResults] = useState([])
  const [searchingAnime, setSearchingAnime] = useState(false)
  const [addingAnimeId, setAddingAnimeId] = useState(null)

  const [selectedAnime, setSelectedAnime] = useState([])

  // Fetch Watchlist and saved anime IDs.
  useEffect(() => {
    let active = true

    async function fetchWatchlist() {
      if (!user?.id) {
        if (active) {
          setAnimeList([])
          setSavedAnimeIds([])
          setLoading(false)
        }
        return
      }

      setLoading(true)
      setError('')

      try {
        const { data, error: fetchError } = await supabase
          .from('anime')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        if (!active) return

        if (fetchError) {
          setError(fetchError.message)
          return
        }

        const savedAnime = data || []

        setAnimeList(
          savedAnime.filter((anime) => anime.is_watchlist),
        )

        setSavedAnimeIds(
          savedAnime
            .map((anime) => Number(anime.anilist_id))
            .filter(Number.isFinite),
        )
      } catch (fetchError) {
        if (active) {
          setError(
            fetchError.message || 'Unable to load your Watchlist.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchWatchlist()

    return () => {
      active = false
    }
  }, [user?.id])

  // Automatically search AniList while typing.
  useEffect(() => {
    if (!franchiseModal) return

    const term = animeSearch.trim()

    if (term.length < 2) return

    let active = true

    const timeoutId = setTimeout(async () => {
      setSearchingAnime(true)
      setError('')

      try {
        const response = await fetch(ANILIST_API, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            query: ANILIST_SEARCH_QUERY,
            variables: { search: term },
          }),
        })

        const result = await response.json()

        if (!response.ok || result.errors) {
          throw new Error(
            result.errors?.[0]?.message ||
              'Unable to search AniList right now.',
          )
        }

        if (!active) return

        setAnimeSearchResults(result.data?.Page?.media || [])
      } catch (searchError) {
        if (!active) return

        console.error('AniList search error:', searchError)
        setAnimeSearchResults([])

        setError(
          searchError.message?.includes('Failed to fetch')
            ? 'Could not connect to AniList. Please check your connection and try again.'
            : searchError.message ||
                'Something went wrong while searching.',
        )
      } finally {
        if (active) setSearchingAnime(false)
      }
    }, 400)

    return () => {
      active = false
      clearTimeout(timeoutId)
    }
  }, [animeSearch, franchiseModal])

  // Group existing Watchlist entries by franchise.
  const franchiseMap = useMemo(() => {
    const groups = new Map()

    animeList.forEach((anime) => {
      const key =
        anime.franchise_id ||
        (anime.franchise_name?.trim()
          ? getManualFranchiseId(anime.franchise_name)
          : `individual-${anime.id}`)

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          title: anime.franchise_name || anime.title || 'Unknown Franchise',
          anime: [],
        })
      }

      groups.get(key).anime.push(anime)
    })

    return groups
  }, [animeList])

  const franchises = useMemo(
    () => Array.from(franchiseMap.values()),
    [franchiseMap],
  )

  const franchiseOptions = useMemo(() => {
    return franchises.map((group) => {
      const firstAnime = group.anime[0]

      return {
        key: group.key,
        id:
          firstAnime.franchise_id ||
          getManualFranchiseId(
            firstAnime.franchise_name,
            firstAnime.id,
          ),
        name: group.title,
      }
    })
  }, [franchises])

  const filteredFranchises = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) return franchises

    return franchises.filter((group) => (
      group.title.toLowerCase().includes(query) ||
      group.anime.some((anime) =>
        anime.title?.toLowerCase().includes(query),
      )
    ))
  }, [franchises, search])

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

  function toggleAnimeSelection(anime) {
    setSelectedAnime((previous) => {
      const alreadySelected = previous.some(
        (item) => item.id === anime.id,
      )

      if (alreadySelected) {
        return previous.filter((item) => item.id !== anime.id)
      }

      return [...previous, anime]
    })
  }

  function clearAnimeSelection() {
    setSelectedAnime([])
  }

  function openAddAnimeModal(group) {
    const firstAnime = group.anime[0]

    setFranchiseModal({
      type: 'existing',
      franchiseId:
        firstAnime.franchise_id ||
        getManualFranchiseId(
          firstAnime.franchise_name,
          firstAnime.id,
        ),
      franchiseName: group.title,
      groupKey: group.key,
    })

    setAnimeSearch('')
    setAnimeSearchResults([])
    setSearchingAnime(false)
    setNewFranchiseName('')
    setSelectedAnime([])
    setError('')
    setMessage('')
  }

  function openCreateFranchiseModal() {
    setFranchiseModal({
      type: 'new',
      franchiseId: null,
      franchiseName: '',
      groupKey: null,
    })

    setAnimeSearch('')
    setAnimeSearchResults([])
    setSearchingAnime(false)
    setNewFranchiseName('')
    setSelectedAnime([])
    setError('')
    setMessage('')
  }

  function closeFranchiseModal() {
    if (addingAnimeId !== null) return

    setFranchiseModal(null)
    setAnimeSearch('')
    setAnimeSearchResults([])
    setSearchingAnime(false)
    setNewFranchiseName('')
    setSelectedAnime([])
  }

  // Add only the anime explicitly selected by the user.
  async function addAnimeToFranchise(selectedAnimeList) {
    if (
      !user?.id ||
      !franchiseModal ||
      addingAnimeId !== null ||
      selectedAnimeList.length === 0
    ) return

    let targetId
    let targetName
    let targetGroup = null

    if (franchiseModal.type === 'existing') {
      targetName = franchiseModal.franchiseName
      targetId = franchiseModal.franchiseId

      targetGroup = franchises.find(
        (group) => group.key === franchiseModal.groupKey,
      ) || null
    } else {
      targetName = newFranchiseName.trim()

      if (!targetName) {
        setError('Enter a name for your new franchise first.')
        return
      }

      const matchingGroup = franchiseOptions.find(
        (group) =>
          group.name.toLowerCase() === targetName.toLowerCase(),
      )

      if (matchingGroup) {
        targetId = matchingGroup.id
        targetName = matchingGroup.name

        targetGroup = franchises.find(
          (group) => group.key === matchingGroup.key,
        ) || null
      } else {
        targetId = `manual-${selectedAnimeList[0].id}`
      }
    }

    setAddingAnimeId(selectedAnimeList[0].id)
    setError('')
    setMessage('')

    try {
      const uniqueSelections = selectedAnimeList.filter(
        (anime, index, self) =>
          self.findIndex((item) => item.id === anime.id) === index,
      )

      const animeToAdd = uniqueSelections.filter(
        (anime) => !savedAnimeIds.includes(Number(anime.id)),
      )

      if (animeToAdd.length === 0) {
        setError(
          'All selected anime are already saved in your Collection or Watchlist.',
        )
        return
      }

      const { data: existingAnime, error: duplicateError } = await supabase
        .from('anime')
        .select('anilist_id')
        .eq('user_id', user.id)
        .in('anilist_id', animeToAdd.map((anime) => anime.id))

      if (duplicateError) {
        setError(duplicateError.message)
        return
      }

      const alreadySavedIds = new Set(
        (existingAnime || []).map(
          (anime) => Number(anime.anilist_id),
        ),
      )

      const finalSelection = animeToAdd.filter(
        (anime) => !alreadySavedIds.has(Number(anime.id)),
      )

      if (finalSelection.length === 0) {
        setError(
          'All selected anime are already saved in your Collection or Watchlist.',
        )
        return
      }

      const existingGroupIds = targetGroup
        ? targetGroup.anime.map((anime) => anime.id)
        : []

      if (existingGroupIds.length > 0) {
        const { error: groupUpdateError } = await supabase
          .from('anime')
          .update({
            franchise_id: targetId,
            franchise_name: targetName,
          })
          .in('id', existingGroupIds)
          .eq('user_id', user.id)
          .eq('is_watchlist', true)

        if (groupUpdateError) {
          setError(groupUpdateError.message)
          return
        }
      }

      const newAnimeEntries = finalSelection.map((anime) => ({
        user_id: user.id,
        anilist_id: anime.id,
        title:
          anime.title?.english ||
          anime.title?.romaji ||
          anime.title?.native ||
          'Unknown Anime',
        image_url:
          anime.coverImage?.large ||
          anime.coverImage?.medium ||
          null,
        total_episodes: anime.episodes || 0,
        episodes_watched: 0,
        status: 'Planning',
        rating: null,
        is_favourite: false,
        is_watchlist: true,
        anime_type: anime.format || 'Anime',
        franchise_id: targetId,
        franchise_name: targetName,
      }))

      const { data: insertedAnime, error: insertError } = await supabase
        .from('anime')
        .insert(newAnimeEntries)
        .select()

      if (insertError) {
        setError(insertError.message)
        return
      }

      setSavedAnimeIds((previous) => [
        ...previous,
        ...finalSelection.map((anime) => Number(anime.id)),
      ])

      setAnimeList((previous) => [
        ...(insertedAnime || []),
        ...previous.map((item) =>
          existingGroupIds.includes(item.id)
            ? {
                ...item,
                franchise_id: targetId,
                franchise_name: targetName,
              }
            : item,
        ),
      ])

      setExpanded((previous) => ({
        ...previous,
        [targetId]: true,
      }))

      setMessage(
        `${insertedAnime.length} anime added to "${targetName}" in your Watchlist.`,
      )

      setFranchiseModal(null)
      setAnimeSearch('')
      setAnimeSearchResults([])
      setNewFranchiseName('')
      setSelectedAnime([])
    } catch (addError) {
      console.error('Add anime error:', addError)
      setError(
        addError.message || 'Unable to add anime. Please try again.',
      )
    } finally {
      setAddingAnimeId(null)
    }
  }

  // Move only the selected anime into My Collection.
  async function startWatching(anime) {
    if (
      !user?.id ||
      updatingId !== null ||
      deletingFranchiseId !== null
    ) return

    setUpdatingId(anime.id)
    setError('')
    setMessage('')

    try {
      const { error: updateError } = await supabase
        .from('anime')
        .update({
          status: 'Watching',
          is_watchlist: false,
        })
        .eq('id', anime.id)
        .eq('user_id', user.id)
        .eq('is_watchlist', true)

      if (updateError) {
        setError(updateError.message)
      } else {
        setAnimeList((previous) =>
          previous.filter((item) => item.id !== anime.id),
        )

        setMessage(
          `${anime.title} moved to My Collection as Currently Watching. Other franchise titles remain in your Watchlist.`,
        )
      }
    } catch (updateError) {
      setError(
        updateError.message || 'Unable to move anime to My Collection.',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  function removeAnime(anime) {
    if (updatingId !== null || deletingFranchiseId !== null) return

    setDeleteConfirmation({
      type: 'anime',
      anime,
      title: 'Remove from Watchlist?',
      message: `Are you sure you want to remove "${anime.title}" from your Watchlist?`,
    })
  }

  function removeFranchise(group) {
    if (
      updatingId !== null ||
      deletingFranchiseId !== null ||
      !group?.anime?.length
    ) return

    const firstAnime = group.anime[0]
    const franchiseId = firstAnime.franchise_id
    const animeIds = group.anime.map((anime) => anime.id)
    const count = group.anime.length

    setDeleteConfirmation({
      type: 'franchise',
      franchiseId,
      anime: firstAnime,
      animeIds,
      groupKey: group.key,
      franchiseName: group.title,
      count,
      title: 'Delete Entire Franchise?',
      message: `This will remove all ${count} anime entries belonging to "${group.title}" from your Watchlist. Your My Collection entries and other franchises will not be affected.`,
    })
  }

  async function confirmDelete() {
    if (
      !user?.id ||
      !deleteConfirmation ||
      updatingId !== null ||
      deletingFranchiseId !== null
    ) return

    const confirmation = deleteConfirmation
    setError('')
    setMessage('')

    try {
      if (confirmation.type === 'anime') {
        const anime = confirmation.anime

        setUpdatingId(anime.id)

        const { error: deleteError } = await supabase
          .from('anime')
          .delete()
          .eq('id', anime.id)
          .eq('user_id', user.id)
          .eq('is_watchlist', true)

        if (deleteError) {
          setError(deleteError.message)
        } else {
          setAnimeList((previous) =>
            previous.filter((item) => item.id !== anime.id),
          )

          setSavedAnimeIds((previous) =>
            previous.filter(
              (id) => id !== Number(anime.anilist_id),
            ),
          )

          setMessage(`${anime.title} removed from your Watchlist.`)
        }

        setUpdatingId(null)
      }

      if (confirmation.type === 'franchise') {
        const {
          franchiseId,
          animeIds,
          franchiseName,
          count,
          groupKey,
        } = confirmation

        setDeletingFranchiseId(groupKey)

        let deleteQuery = supabase
          .from('anime')
          .delete()
          .eq('user_id', user.id)
          .eq('is_watchlist', true)

        if (franchiseId) {
          deleteQuery = deleteQuery.eq('franchise_id', franchiseId)
        } else {
          deleteQuery = deleteQuery.in('id', animeIds)
        }

        const { error: deleteError } = await deleteQuery

        if (deleteError) {
          setError(deleteError.message)
        } else {
          const deletedAnime = animeList.filter((item) =>
            franchiseId
              ? item.franchise_id === franchiseId
              : animeIds.includes(item.id),
          )

          const deletedAnilistIds = new Set(
            deletedAnime.map((item) => Number(item.anilist_id)),
          )

          setAnimeList((previous) =>
            previous.filter((item) =>
              franchiseId
                ? item.franchise_id !== franchiseId
                : !animeIds.includes(item.id),
            ),
          )

          setSavedAnimeIds((previous) =>
            previous.filter((id) => !deletedAnilistIds.has(id)),
          )

          setExpanded((previous) => {
            const next = { ...previous }
            delete next[groupKey]
            return next
          })

          setMessage(
            `${count} ${count === 1 ? 'anime' : 'anime entries'} from "${franchiseName}" removed from your Watchlist.`,
          )
        }

        setDeletingFranchiseId(null)
      }
    } catch (deleteError) {
      console.error('Delete anime error:', deleteError)
      setError(
        deleteError.message || 'Unable to delete anime. Please try again.',
      )
      setUpdatingId(null)
      setDeletingFranchiseId(null)
    } finally {
      setDeleteConfirmation(null)
    }
  }

  function toggleFranchise(key) {
    setExpanded((previous) => ({
      ...previous,
      [key]: !previous[key],
    }))
  }

  // Render only the skeleton during loading.
  if (loading) {
    return (
      <div className="watchlist-page min-h-screen pb-12">
        <WatchlistSkeleton />
      </div>
    )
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
              Your planned anime adventures, all organised in one place.
              Start watching any individual anime whenever you're ready.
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
        <div className="flex items-start justify-between gap-3 rounded-lg border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-400">
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage('')}
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Search and Franchise Creation */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold">
              Your <span className="text-[#e50914]">Watchlist</span>
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Manage your planned anime and franchises.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {animeList.length > 0 && (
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
            )}

            <button
              type="button"
              onClick={openCreateFranchiseModal}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#e50914] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#c90711]"
            >
              <Plus size={15} />
              Create Franchise
            </button>
          </div>
        </div>
      </section>

      {/* Content */}
      {animeList.length === 0 ? (
        <div className="watchlist-surface flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#0d0f17] px-5 text-center">
          <div className="mb-5 rounded-2xl border border-red-500/20 bg-red-500/10 p-5">
            <Bookmark size={32} className="text-[#e50914]" />
          </div>

          <h2 className="text-xl font-bold">Your Watchlist is Empty</h2>

          <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
            Discover anime and add them to your Watchlist.
            Your planned anime will appear here.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="flex items-center gap-2 rounded-lg bg-[#e50914] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#c90711]"
            >
              <Plus size={16} />
              Explore Anime
            </button>

            <button
              type="button"
              onClick={openCreateFranchiseModal}
              className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10"
            >
              <Layers3 size={16} />
              Create Franchise
            </button>
          </div>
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
            // All franchises are collapsed unless explicitly opened.
            const isExpanded = expanded[group.key] === true

            const sortedAnime = [...group.anime].sort((a, b) => (
              (relationOrder[a.relation_type] ?? 10) -
              (relationOrder[b.relation_type] ?? 10)
            ))

            const firstAnime = sortedAnime[0]

            return (
              <section
                key={group.key}
                className="watchlist-surface overflow-hidden rounded-xl border border-white/10 bg-[#0d0f17] transition duration-300 hover:border-red-500/30"
              >
                {/* Franchise Header */}
                <div className="relative">
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-red-950/30 via-transparent to-transparent" />

                  <div className="relative flex items-center gap-3 p-4 sm:gap-4 sm:p-5">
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
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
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
                        {group.anime.length} anime in your Watchlist
                      </p>

                      <div className="mt-3 h-1 w-full max-w-48 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full w-full rounded-full bg-[#e50914]" />
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <button
                        type="button"
                        onClick={() => removeFranchise(group)}
                        disabled={
                          updatingId !== null ||
                          deletingFranchiseId !== null
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/25 bg-red-500/10 px-2.5 py-2 text-[10px] font-semibold text-red-400 transition hover:bg-red-500/20 disabled:opacity-50 sm:px-3"
                        title="Delete all anime in this franchise from Watchlist"
                      >
                        {deletingFranchiseId === group.key ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Trash2 size={13} />
                        )}
                        <span className="hidden sm:inline">Delete Franchise</span>
                        <span className="sm:hidden">Delete All</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleFranchise(group.key)}
                        aria-expanded={isExpanded}
                        className="watchlist-inner flex items-center gap-2 rounded-lg border border-white/10 bg-[#191c27] px-3 py-2 text-xs font-semibold text-gray-300 transition hover:border-red-500/40 hover:text-white"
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
                </div>

                {/* Anime Entries */}
                {isExpanded && (
                  <div className="watchlist-entries border-t border-white/8 bg-[#08090d]/60 p-3 sm:p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                        Franchise Entries
                      </p>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-gray-600">
                          Watchlist
                        </span>

                        <button
                          type="button"
                          onClick={() => openAddAnimeModal(group)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#e50914] px-3 py-2 text-[10px] font-bold text-white transition hover:bg-[#c90711]"
                        >
                          <Plus size={13} />
                          Add Anime
                        </button>
                      </div>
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
                                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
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
                              type="button"
                              onClick={() => startWatching(anime)}
                              disabled={
                                updatingId !== null ||
                                deletingFranchiseId !== null
                              }
                              className="flex items-center gap-1.5 rounded-md bg-[#e50914] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#c90711] disabled:opacity-50"
                              title="Move this anime to Currently Watching"
                            >
                              {updatingId === anime.id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Play size={13} fill="currentColor" />
                              )}
                              <span className="hidden sm:inline">Start</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => removeAnime(anime)}
                              disabled={
                                updatingId !== null ||
                                deletingFranchiseId !== null
                              }
                              className="rounded-md border border-white/10 p-2 text-gray-500 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                              title="Remove anime from Watchlist"
                            >
                              <Trash2 size={14} />
                            </button>

                            <button
                              type="button"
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
      {animeList.length > 0 && (
        <div className="watchlist-surface flex items-center gap-3 rounded-xl border border-white/5 bg-[#0d0f17] px-4 py-4">
          <div className="rounded-lg bg-red-500/10 p-2">
            <Layers3 size={17} className="text-[#e50914]" />
          </div>

          <p className="text-xs leading-5 text-gray-500">
            Your franchises are organised using their saved information.
            Starting an anime moves only that individual title into My
            Collection. The remaining franchise titles stay in Watchlist.
          </p>
        </div>
      )}

      {/* Add Anime / Create Franchise Modal */}
      {franchiseModal && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={closeFranchiseModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="watchlist-franchise-modal-title"
            className="max-h-[90vh] w-full max-w-xl animate-[deletePopup_0.25s_ease-out] overflow-hidden rounded-2xl border border-white/10 bg-[#171717] shadow-2xl shadow-black/60"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/8 p-5">
              <div>
                <div className="mb-1 flex items-center gap-2 text-red-400">
                  <FolderOpen size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">
                    Watchlist Franchise
                  </span>
                </div>

                <h2
                  id="watchlist-franchise-modal-title"
                  className="text-lg font-bold text-white"
                >
                  {franchiseModal.type === 'existing'
                    ? 'Add Anime to Franchise'
                    : 'Create New Franchise'}
                </h2>

                <p className="mt-1 text-[11px] text-gray-500">
                  {franchiseModal.type === 'existing'
                    ? `Adding anime to ${franchiseModal.franchiseName}`
                    : 'Choose a franchise name and select anime to add.'}
                </p>
              </div>

              <button
                type="button"
                onClick={closeFranchiseModal}
                disabled={addingAnimeId !== null}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                aria-label="Close popup"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[calc(90vh-90px)] space-y-4 overflow-y-auto p-5">
              {franchiseModal.type === 'new' && (
                <div>
                  <label
                    htmlFor="watchlist-new-franchise-name"
                    className="mb-2 block text-xs font-semibold text-gray-300"
                  >
                    Franchise Name
                  </label>

                  <input
                    id="watchlist-new-franchise-name"
                    type="text"
                    value={newFranchiseName}
                    onChange={(event) =>
                      setNewFranchiseName(event.target.value)
                    }
                    placeholder="Example: One Piece"
                    maxLength={100}
                    className="w-full rounded-lg border border-white/10 bg-[#222] px-3 py-3 text-xs text-white outline-none transition placeholder:text-gray-500 focus:border-red-500"
                  />
                </div>
              )}

              {/* AniList Search */}
              <div className="space-y-2">
                <label
                  htmlFor="watchlist-anime-search"
                  className="block text-xs font-semibold text-gray-300"
                >
                  Search Anime
                </label>

                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    id="watchlist-anime-search"
                    type="text"
                    value={animeSearch}
                    onChange={(event) => {
                      setAnimeSearch(event.target.value)
                      setAnimeSearchResults([])
                      setSearchingAnime(false)
                      setError('')
                    }}
                    placeholder="Type an anime name, e.g. Naruto..."
                    autoComplete="off"
                    className="w-full rounded-lg border border-white/10 bg-[#222] py-3 pl-9 pr-10 text-xs text-white outline-none transition placeholder:text-gray-500 focus:border-red-500"
                  />

                  {searchingAnime && (
                    <Loader2
                      size={15}
                      className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-red-400"
                    />
                  )}

                  {!searchingAnime && animeSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setAnimeSearch('')
                        setAnimeSearchResults([])
                        setSearchingAnime(false)
                        setError('')
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                      aria-label="Clear anime search"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <p className="text-[10px] text-gray-500">
                  Search for anime and select multiple results.
                </p>
              </div>

              {/* Search Results */}
              {animeSearch.trim().length >= 2 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                      {searchingAnime
                        ? 'Searching AniList...'
                        : `Search Results (${animeSearchResults.length})`}
                    </p>

                    {selectedAnime.length > 0 && (
                      <span className="rounded-md bg-green-500/10 px-2 py-1 text-[10px] font-bold text-green-400">
                        {selectedAnime.length} Selected
                      </span>
                    )}
                  </div>

                  {!searchingAnime &&
                    animeSearchResults.length === 0 &&
                    !error && (
                      <div className="rounded-lg border border-dashed border-white/10 px-4 py-7 text-center">
                        <Search
                          size={22}
                          className="mx-auto mb-2 text-gray-600"
                        />
                        <p className="text-xs text-gray-400">
                          No anime found. Try another search.
                        </p>
                      </div>
                    )}

                  <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                    {animeSearchResults.map((anime) => {
                      const title =
                        anime.title?.english ||
                        anime.title?.romaji ||
                        anime.title?.native ||
                        'Unknown Anime'

                      const alreadyAdded = savedAnimeIds.includes(
                        Number(anime.id),
                      )

                      const isSelected = selectedAnime.some(
                        (item) => item.id === anime.id,
                      )

                      return (
                        <div
                          key={anime.id}
                          className={`flex items-center gap-3 rounded-lg border p-2.5 transition ${
                            isSelected
                              ? 'border-green-500/40 bg-green-500/5'
                              : 'border-white/8 bg-white/3 hover:border-white/15'
                          }`}
                        >
                          <div className="h-16 w-12 shrink-0 overflow-hidden rounded-md bg-[#252525]">
                            {anime.coverImage?.medium ||
                            anime.coverImage?.large ? (
                              <img
                                src={
                                  anime.coverImage.medium ||
                                  anime.coverImage.large
                                }
                                alt={title}
                                className="h-full w-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center">
                                <Film
                                  size={16}
                                  className="text-gray-600"
                                />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="line-clamp-2 text-xs font-semibold text-white">
                              {title}
                            </h3>

                            <div className="mt-1 flex flex-wrap gap-x-2 text-[10px] text-gray-500">
                              <span>{anime.format || 'Anime'}</span>
                              <span>{anime.episodes || '?'} episodes</span>

                              {anime.startDate?.year && (
                                <span>{anime.startDate.year}</span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleAnimeSelection(anime)}
                            disabled={
                              alreadyAdded || addingAnimeId !== null
                            }
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              alreadyAdded
                                ? 'bg-white/10 text-gray-500'
                                : isSelected
                                  ? 'bg-green-600 text-white'
                                  : 'bg-red-600 text-white hover:bg-red-500'
                            }`}
                          >
                            {alreadyAdded || isSelected ? (
                              <Check size={12} />
                            ) : (
                              <Plus size={12} />
                            )}

                            {alreadyAdded
                              ? 'Added'
                              : isSelected
                                ? 'Selected'
                                : 'Select'}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {animeSearch.trim().length < 2 && (
                <div className="rounded-lg border border-dashed border-white/10 px-4 py-8 text-center">
                  <Search
                    size={22}
                    className="mx-auto mb-2 text-gray-600"
                  />
                  <p className="text-xs text-gray-400">
                    Type at least 2 letters to find anime.
                  </p>
                  <p className="mt-1 text-[10px] text-gray-600">
                    For example: nar, one, demon, attack.
                  </p>
                </div>
              )}

              <p className="text-[10px] leading-5 text-gray-500">
                Only the anime you select will be added to your Watchlist.
                Other seasons, movies, OVAs and specials will not be added
                automatically. Your Collection entries remain separate.
              </p>

              {/* Multi-Select Footer */}
              {selectedAnime.length > 0 && (
                <div className="sticky bottom-0 border-t border-white/10 bg-[#171717] pt-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-white">
                        {selectedAnime.length} Anime Selected
                      </p>

                      <p className="mt-1 text-[10px] text-gray-500">
                        Ready to add to{' '}
                        {franchiseModal.franchiseName ||
                          newFranchiseName ||
                          'your new franchise'}.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={clearAnimeSelection}
                      disabled={addingAnimeId !== null}
                      className="shrink-0 text-xs font-semibold text-red-400 transition hover:text-red-300 disabled:opacity-50"
                    >
                      Clear Selection
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => addAnimeToFranchise(selectedAnime)}
                    disabled={
                      addingAnimeId !== null ||
                      (franchiseModal.type === 'new' &&
                        !newFranchiseName.trim())
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#e50914] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#c90711] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {addingAnimeId !== null ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Adding Anime...
                      </>
                    ) : (
                      <>
                        <Plus size={16} />
                        Add Selected ({selectedAnime.length})
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirmation && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => {
            if (
              updatingId === null &&
              deletingFranchiseId === null
            ) {
              setDeleteConfirmation(null)
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="watchlist-delete-title"
            className="w-full max-w-sm animate-[deletePopup_0.25s_ease-out] overflow-hidden rounded-2xl border border-red-500/20 bg-[#171717] shadow-2xl shadow-black/60"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex justify-end p-3 pb-0">
              <button
                type="button"
                onClick={() => setDeleteConfirmation(null)}
                disabled={
                  updatingId !== null ||
                  deletingFranchiseId !== null
                }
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
                id="watchlist-delete-title"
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
                  disabled={
                    updatingId !== null ||
                    deletingFranchiseId !== null
                  }
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={
                    updatingId !== null ||
                    deletingFranchiseId !== null
                  }
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updatingId !== null ||
                  deletingFranchiseId !== null ? (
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

export default Watchlist
