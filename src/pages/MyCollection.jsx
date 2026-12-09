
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
  FolderOpen,
  AlertCircle,
  RefreshCw,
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

const ANIME_STATUSES = [
  'Planning',
  'Watching',
  'Completed',
  'On Hold',
  'Dropped',
]

const FILTERS = ['All', ...ANIME_STATUSES]

function getAnimeTitle(anime) {
  return (
    anime.title?.english ||
    anime.title?.romaji ||
    anime.title?.native ||
    anime.title ||
    'Unknown Anime'
  )
}

function getAnimeImage(anime) {
  return (
    anime.image_url ||
    anime.coverImage?.large ||
    anime.coverImage?.medium ||
    null
  )
}

function getProgress(anime) {
  const total = Number(anime.total_episodes) || 0
  const watched = Number(anime.episodes_watched) || 0

  if (total <= 0) return 0

  return Math.min(100, (watched / total) * 100)
}

function getMainFranchiseAnime(animeList) {
  return (
    animeList.find((anime) => {
      const relationValues = [
        anime.relation_type,
        anime.relation,
      ]

      return relationValues.some((value) =>
        String(value || '').toLowerCase().includes('main'),
      )
    }) || animeList[0]
  )
}

/* -------------------------------------------------------
   COLLECTION THEME STYLES
------------------------------------------------------- */

const COLLECTION_THEME_STYLES = `
  .collection-page {
    --collection-surface: #111114;
    --collection-card: #191919;
    --collection-card-end: #101010;
    --collection-panel: #141414;
    --collection-inner-card: #181818;
    --collection-poster-bg: #222222;
    --collection-control: #202020;
    --collection-input: rgba(255,255,255,.045);
    --collection-heading: #ffffff;
    --collection-text: #d1d5db;
    --collection-muted: #9ca3af;
    --collection-subtle: #6b7280;
    --collection-border: rgba(255,255,255,.09);
    --collection-soft-border: rgba(255,255,255,.06);
    --collection-hover: rgba(255,255,255,.045);
    --collection-progress-track: rgba(255,255,255,.10);
    --collection-poster-placeholder: #777777;
    color: var(--collection-heading);
  }

  html[data-theme="light"] .collection-page {
    --collection-surface: #ffffff;
    --collection-card: #ffffff;
    --collection-card-end: #f8fafc;
    --collection-panel: #f1f3f6;
    --collection-inner-card: #ffffff;
    --collection-poster-bg: #e8ebf0;
    --collection-control: #f1f3f6;
    --collection-input: #ffffff;
    --collection-heading: #171923;
    --collection-text: #374151;
    --collection-muted: #596273;
    --collection-subtle: #737d8d;
    --collection-border: rgba(15,23,42,.13);
    --collection-soft-border: rgba(15,23,42,.09);
    --collection-hover: rgba(15,23,42,.045);
    --collection-progress-track: rgba(15,23,42,.11);
    --collection-poster-placeholder: #8993a3;
  }

  html[data-theme="red"] .collection-page {
    --collection-surface: #210d10;
    --collection-card: #321116;
    --collection-card-end: #200b0e;
    --collection-panel: #260d11;
    --collection-inner-card: #351319;
    --collection-poster-bg: #3b171e;
    --collection-control: #351319;
    --collection-input: rgba(255,255,255,.055);
    --collection-heading: #fff1f2;
    --collection-text: #f3dadd;
    --collection-muted: #d4aeb3;
    --collection-subtle: #bd9299;
    --collection-border: rgba(255,190,198,.15);
    --collection-soft-border: rgba(255,190,198,.10);
    --collection-hover: rgba(255,220,225,.055);
    --collection-progress-track: rgba(255,220,225,.12);
    --collection-poster-placeholder: #d3a5ac;
  }

  /* Franchise outer card */
  .collection-page .collection-franchise-card {
    background: linear-gradient(
      135deg,
      var(--collection-card),
      var(--collection-card-end)
    ) !important;
    border-color: var(--collection-border) !important;
  }

  /* Franchise clickable header */
  .collection-page .collection-franchise-toggle {
    color: var(--collection-heading) !important;
  }

  .collection-page .collection-franchise-toggle:hover {
    background: var(--collection-hover) !important;
  }

  /* Main franchise poster container */
  .collection-page .collection-franchise-poster {
    background: var(--collection-poster-bg) !important;
    border-color: var(--collection-border) !important;
  }

  .collection-page .collection-franchise-poster img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .collection-page .collection-franchise-poster-fallback {
    color: var(--collection-poster-placeholder) !important;
  }

  /* Franchise title and metadata */
  .collection-page .collection-franchise-title {
    color: var(--collection-heading) !important;
  }

  .collection-page .collection-franchise-muted {
    color: var(--collection-muted) !important;
  }

  .collection-page .collection-franchise-subtle {
    color: var(--collection-subtle) !important;
  }

  .collection-page .collection-franchise-expand-control {
    color: var(--collection-muted) !important;
  }

  /* Expanded franchise panel */
  .collection-page .collection-franchise-expanded {
    background: var(--collection-panel) !important;
    border-color: var(--collection-border) !important;
  }

  .collection-page .collection-franchise-panel-heading {
    color: var(--collection-muted) !important;
  }

  /* Anime cards inside expanded franchise */
  .collection-page .collection-franchise-anime-card {
    background: var(--collection-inner-card) !important;
    border-color: var(--collection-border) !important;
  }

  .collection-page .collection-franchise-anime-poster {
    background: var(--collection-poster-bg) !important;
  }

  .collection-page .collection-franchise-anime-poster img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .collection-page .collection-franchise-anime-fallback {
    color: var(--collection-poster-placeholder) !important;
  }

  .collection-page .collection-franchise-anime-title {
    color: #ffffff !important;
  }

  html[data-theme="light"] .collection-page .collection-franchise-anime-title {
    color: #ffffff !important;
  }

  .collection-page .collection-franchise-anime-info {
    color: var(--collection-muted) !important;
  }

  .collection-page .collection-franchise-anime-subtle {
    color: var(--collection-subtle) !important;
  }

  .collection-page .collection-franchise-progress-track {
    background: var(--collection-progress-track) !important;
  }

  /* General controls */
  .collection-page .collection-themed-control {
    background: var(--collection-control) !important;
    color: var(--collection-text) !important;
    border-color: var(--collection-border) !important;
  }

  .collection-page .collection-themed-input {
    background: var(--collection-input) !important;
    color: var(--collection-heading) !important;
    border-color: var(--collection-border) !important;
  }

  .collection-page .collection-themed-input::placeholder {
    color: var(--collection-subtle) !important;
  }

  .collection-page .collection-themed-surface {
    background: var(--collection-surface) !important;
    border-color: var(--collection-border) !important;
  }

  .collection-page .collection-themed-text {
    color: var(--collection-heading) !important;
  }

  .collection-page .collection-themed-muted {
    color: var(--collection-muted) !important;
  }

  /* Light and red theme dropdown options */
  .collection-page select option {
    background: var(--collection-control);
    color: var(--collection-text);
  }

  @media (prefers-reduced-motion: reduce) {
    .collection-page .collection-franchise-card,
    .collection-page .collection-franchise-toggle,
    .collection-page .collection-franchise-anime-card {
      transition: none !important;
    }
  }
`

/* -------------------------------------------------------
   FULL PAGE LOADING SKELETON
------------------------------------------------------- */

function CollectionSkeleton() {
  return (
    <div
      className="collection-skeleton space-y-6 pb-4"
      aria-label="Loading your collection"
      aria-busy="true"
    >
      <style>{`
        .collection-skeleton {
          --sk-base: rgba(255,255,255,.065);
          --sk-highlight: rgba(255,255,255,.14);
          --sk-border: rgba(255,255,255,.08);
          --sk-surface: rgba(255,255,255,.035);
        }

        html[data-theme="light"] .collection-skeleton {
          --sk-base: rgba(15,23,42,.075);
          --sk-highlight: rgba(15,23,42,.15);
          --sk-border: rgba(15,23,42,.10);
          --sk-surface: rgba(15,23,42,.025);
        }

        html[data-theme="red"] .collection-skeleton {
          --sk-base: rgba(255,255,255,.075);
          --sk-highlight: rgba(255,255,255,.17);
          --sk-border: rgba(255,255,255,.11);
          --sk-surface: rgba(255,255,255,.045);
        }

        .collection-skeleton .sk-block {
          position: relative;
          overflow: hidden;
          background: var(--sk-base);
          border-radius: 7px;
        }

        .collection-skeleton .sk-block::after {
          content: "";
          position: absolute;
          inset: 0;
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent,
            var(--sk-highlight),
            transparent
          );
          animation: collectionShimmer 1.45s infinite;
        }

        .collection-skeleton .sk-surface {
          overflow: hidden;
          border: 1px solid var(--sk-border);
          background: var(--sk-surface);
          border-radius: 13px;
        }

        @keyframes collectionShimmer {
          100% {
            transform: translateX(100%);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .collection-skeleton .sk-block::after {
            animation: none;
          }
        }
      `}</style>

      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex items-center gap-2">
            <div className="sk-block h-4 w-4 rounded-full" />
            <div className="sk-block h-3 w-36" />
          </div>
          <div className="sk-block h-8 w-52 max-w-full sm:h-9 sm:w-64" />
          <div className="sk-block h-3 w-64 max-w-full" />
        </div>
        <div className="sk-block h-10 w-full rounded-lg sm:w-32" />
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="sk-surface p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="sk-block h-3 w-20 max-w-[75%]" />
              <div className="sk-block h-4 w-4 rounded-full" />
            </div>
            <div className="sk-block mt-3 h-7 w-12" />
          </div>
        ))}
      </div>

      <div className="sk-surface flex h-11 items-center gap-3 px-3">
        <div className="sk-block h-4 w-4 rounded-full" />
        <div className="sk-block h-3 w-44 max-w-[70%]" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="sk-surface flex gap-1 p-1">
          <div className="sk-block h-9 w-24 rounded-md" />
          <div className="sk-block h-9 w-28 rounded-md" />
        </div>
        <div className="sk-block h-3 w-16" />
      </div>

      <div className="flex gap-2 overflow-hidden pb-2">
        <div className="sk-block h-4 w-4 shrink-0 rounded-full" />
        {[65, 76, 78, 72, 64, 62].map((width, index) => (
          <div
            key={index}
            className="sk-block h-8 shrink-0 rounded-lg"
            style={{ width }}
          />
        ))}
      </div>

      <div
        className="flex items-center justify-between gap-3 border-b pb-3"
        style={{ borderColor: 'var(--sk-border)' }}
      >
        <div className="flex items-center gap-3">
          <div className="sk-block h-4 w-24" />
          <div className="sk-block h-3 w-16" />
        </div>
        <div className="sk-block h-3 w-20" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {Array.from({ length: 12 }).map((_, index) => (
          <div key={index} className="sk-surface">
            <div className="sk-block aspect-3/4 rounded-none" />
            <div className="space-y-3 p-3">
              <div className="sk-block h-3 w-4/5" />
              <div className="sk-block h-3 w-2/5" />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="sk-block h-2 w-20" />
                  <div className="sk-block h-2 w-10" />
                </div>
                <div className="sk-block h-1.5 w-full rounded-full" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="sk-block h-3 w-20" />
                <div className="sk-block h-8 w-14 rounded-md" />
              </div>
              <div className="sk-block h-8 w-full rounded-md" />
              <div
                className="flex items-center justify-between border-t pt-2"
                style={{ borderColor: 'var(--sk-border)' }}
              >
                <div className="sk-block h-3 w-16" />
                <div className="sk-block h-7 w-16 rounded-md" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function MyCollection() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [animeList, setAnimeList] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [viewMode, setViewMode] = useState('anime')

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [deletingId, setDeletingId] = useState(null)
  const [deletingFranchiseId, setDeletingFranchiseId] = useState(null)
  const [deleteConfirmation, setDeleteConfirmation] = useState(null)

  const [updatingId, setUpdatingId] = useState(null)
  const [statusUpdatingId, setStatusUpdatingId] = useState(null)
  const [ratingUpdatingId, setRatingUpdatingId] = useState(null)
  const [favouriteUpdatingId, setFavouriteUpdatingId] = useState(null)

  const [episodeDrafts, setEpisodeDrafts] = useState({})
  const [expandedFranchises, setExpandedFranchises] = useState({})

  const [franchiseModal, setFranchiseModal] = useState(null)
  const [newFranchiseName, setNewFranchiseName] = useState('')
  const [animeSearch, setAnimeSearch] = useState('')
  const [animeSearchResults, setAnimeSearchResults] = useState([])
  const [searchingAnime, setSearchingAnime] = useState(false)
  const [addingAnime, setAddingAnime] = useState(false)

  const [selectedAnime, setSelectedAnime] = useState([])

  useEffect(() => {
    let active = true

    async function loadAnime() {
      setLoading(true)
      setLoadError('')

      if (!user?.id) {
        if (active) {
          setAnimeList([])
          setLoading(false)
        }
        return
      }

      try {
        const { data, error: fetchError } = await supabase
          .from('anime')
          .select('*')
          .eq('user_id', user.id)
          .eq('is_watchlist', false)
          .order('created_at', { ascending: false })

        if (fetchError) throw fetchError

        if (active) {
          setAnimeList(data || [])
          setEpisodeDrafts({})
        }
      } catch (fetchError) {
        console.error('Collection loading error:', fetchError)

        if (active) {
          setLoadError(
            fetchError.message || 'Unable to load your collection.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadAnime()

    return () => {
      active = false
    }
  }, [user?.id, reloadKey])

  useEffect(() => {
    if (!franchiseModal) return

    const term = animeSearch.trim()

    if (term.length < 2) return

    let active = true

    const timeoutId = setTimeout(async () => {
      if (active) setSearchingAnime(true)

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

        if (active) {
          setAnimeSearchResults(result.data?.Page?.media || [])
        }
      } catch (searchError) {
        if (!active) return

        console.error('AniList search error:', searchError)

        setAnimeSearchResults([])
        setError(
          searchError.message?.includes('Failed to fetch')
            ? 'Could not connect to AniList. Check your internet connection.'
            : searchError.message || 'Unable to search for anime.',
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

  const franchiseOptions = useMemo(() => {
    const groups = new Map()

    animeList.forEach((anime) => {
      if (!anime.franchise_id) return

      const id = String(anime.franchise_id)

      if (!groups.has(id)) {
        groups.set(id, {
          id: anime.franchise_id,
          name: anime.franchise_name || anime.title || 'Unknown Franchise',
        })
      }
    })

    return Array.from(groups.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    )
  }, [animeList])

  const stats = useMemo(
    () => ({
      total: animeList.length,
      watching: animeList.filter((anime) => anime.status === 'Watching').length,
      completed: animeList.filter((anime) => anime.status === 'Completed').length,
      planning: animeList.filter((anime) => anime.status === 'Planning').length,
    }),
    [animeList],
  )

  const filteredAnime = useMemo(() => {
    const term = search.trim().toLowerCase()

    return animeList.filter((anime) => {
      const matchesSearch = (anime.title || '')
        .toLowerCase()
        .includes(term)

      const matchesFilter =
        filter === 'All' || anime.status === filter

      return matchesSearch && matchesFilter
    })
  }, [animeList, search, filter])

  const franchises = useMemo(() => {
    const groups = new Map()

    animeList.forEach((anime) => {
      const key = anime.franchise_id
        ? String(anime.franchise_id)
        : `individual-${anime.id}`

      if (!groups.has(key)) {
        groups.set(key, {
          id: key,
          franchiseId: anime.franchise_id || null,
          name: anime.franchise_name || anime.title || 'Unknown Franchise',
          anime: [],
        })
      }

      groups.get(key).anime.push(anime)
    })

    return Array.from(groups.values())
      .map((group) => {
        const term = search.trim().toLowerCase()

        const matchesGroupSearch =
          !term ||
          group.name.toLowerCase().includes(term) ||
          group.anime.some((anime) =>
            (anime.title || '').toLowerCase().includes(term),
          )

        const visibleAnime = group.anime.filter((anime) => {
          const matchesSearch =
            !term ||
            group.name.toLowerCase().includes(term) ||
            (anime.title || '').toLowerCase().includes(term)

          const matchesFilter =
            filter === 'All' || anime.status === filter

          return matchesSearch && matchesFilter
        })

        return {
          ...group,
          visibleAnime: matchesGroupSearch ? visibleAnime : [],
        }
      })
      .filter((group) => group.visibleAnime.length > 0)
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [animeList, search, filter])

  function clearMessages() {
    setError('')
    setSuccessMessage('')
  }

  function toggleAnimeSelection(anime) {
    setSelectedAnime((previous) => {
      const exists = previous.some(
        (item) => Number(item.id) === Number(anime.id),
      )

      return exists
        ? previous.filter((item) => Number(item.id) !== Number(anime.id))
        : [...previous, anime]
    })
  }

  function clearAnimeSelection() {
    setSelectedAnime([])
  }

  function openAddAnimeModal(franchise) {
    clearMessages()

    setFranchiseModal({
      type: 'existing',
      franchiseId: franchise.franchiseId,
      franchiseName: franchise.name,
    })

    setAnimeSearch('')
    setAnimeSearchResults([])
    setSearchingAnime(false)
    setNewFranchiseName('')
    setSelectedAnime([])
  }

  function openCreateFranchiseModal() {
    clearMessages()

    setFranchiseModal({
      type: 'new',
      franchiseId: null,
      franchiseName: '',
    })

    setAnimeSearch('')
    setAnimeSearchResults([])
    setSearchingAnime(false)
    setNewFranchiseName('')
    setSelectedAnime([])
  }

  function closeFranchiseModal() {
    if (addingAnime) return

    setFranchiseModal(null)
    setAnimeSearch('')
    setAnimeSearchResults([])
    setNewFranchiseName('')
    setSelectedAnime([])
    setSearchingAnime(false)
  }

  async function addAnimeToFranchise(selectedAnimeList) {
    if (
      !user?.id ||
      !franchiseModal ||
      addingAnime ||
      !selectedAnimeList.length
    ) {
      return
    }

    let targetId
    let targetName

    if (franchiseModal.type === 'existing') {
      targetId = franchiseModal.franchiseId
      targetName = franchiseModal.franchiseName
    } else {
      targetName = newFranchiseName.trim()

      if (!targetName) {
        setError('Enter a name for your new franchise.')
        return
      }

      const matchingGroup = franchiseOptions.find(
        (group) =>
          group.name.toLowerCase() === targetName.toLowerCase(),
      )

      if (matchingGroup) {
        targetId = matchingGroup.id
        targetName = matchingGroup.name
      } else {
        targetId = `manual-${selectedAnimeList[0].id}`
      }
    }

    const uniqueSelections = selectedAnimeList.filter(
      (anime, index, self) =>
        self.findIndex(
          (item) => Number(item.id) === Number(anime.id),
        ) === index,
    )

    setAddingAnime(true)
    clearMessages()

    try {
      const selectedIds = uniqueSelections.map((anime) => Number(anime.id))

      const { data: existingEntries, error: duplicateError } =
        await supabase
          .from('anime')
          .select('anilist_id, is_watchlist')
          .eq('user_id', user.id)
          .in('anilist_id', selectedIds)

      if (duplicateError) throw duplicateError

      const existingIds = new Set(
        (existingEntries || []).map((entry) =>
          Number(entry.anilist_id),
        ),
      )

      const animeToInsert = uniqueSelections.filter(
        (anime) => !existingIds.has(Number(anime.id)),
      )

      if (animeToInsert.length === 0) {
        setError(
          'All selected anime are already saved in your Collection or Watchlist.',
        )
        return
      }

      const newAnimeEntries = animeToInsert.map((anime) => ({
        user_id: user.id,
        anilist_id: anime.id,
        title: getAnimeTitle(anime),
        image_url: getAnimeImage(anime),
        total_episodes: anime.episodes || 0,
        episodes_watched: 0,
        status: 'Planning',
        rating: null,
        is_favourite: false,
        is_watchlist: false,
        anime_type: anime.format || 'Anime',
        franchise_id: targetId,
        franchise_name: targetName,
      }))

      const { data: insertedAnime, error: insertError } = await supabase
        .from('anime')
        .insert(newAnimeEntries)
        .select()

      if (insertError) throw insertError

      const insertedEntries = insertedAnime || []

      setAnimeList((current) => [
        ...insertedEntries,
        ...current,
      ])

      setExpandedFranchises((current) => ({
        ...current,
        [String(targetId)]: true,
      }))

      const skippedCount =
        uniqueSelections.length - insertedEntries.length

      setSuccessMessage(
        `${insertedEntries.length} anime added to "${targetName}".` +
          (skippedCount > 0
            ? ` ${skippedCount} already-saved ${skippedCount === 1 ? 'entry was' : 'entries were'} skipped.`
            : ''),
      )

      setFranchiseModal(null)
      setAnimeSearch('')
      setAnimeSearchResults([])
      setNewFranchiseName('')
      setSelectedAnime([])
    } catch (addError) {
      console.error('Adding anime error:', addError)
      setError(addError.message || 'Unable to add the selected anime.')
    } finally {
      setAddingAnime(false)
    }
  }

  async function updateEpisodes(anime, value) {
    if (!user?.id) return

    const total = Number(anime.total_episodes) || 0
    let watched = Number(value)

    if (!Number.isFinite(watched)) watched = 0

    watched = Math.max(0, Math.floor(watched))

    if (total > 0) watched = Math.min(watched, total)

    setUpdatingId(anime.id)
    clearMessages()

    try {
      const { error: updateError } = await supabase
        .from('anime')
        .update({ episodes_watched: watched })
        .eq('id', anime.id)
        .eq('user_id', user.id)
        .eq('is_watchlist', false)

      if (updateError) throw updateError

      setAnimeList((current) =>
        current.map((item) =>
          item.id === anime.id
            ? { ...item, episodes_watched: watched }
            : item,
        ),
      )
    } catch (updateError) {
      setError(updateError.message || 'Unable to update episode progress.')
    } finally {
      setUpdatingId(null)
    }
  }

  async function updateStatus(anime, newStatus) {
    if (!user?.id) return

    setStatusUpdatingId(anime.id)
    clearMessages()

    const updates = { status: newStatus }

    if (
      newStatus === 'Completed' &&
      Number(anime.total_episodes) > 0
    ) {
      updates.episodes_watched = Number(anime.total_episodes)
    }

    try {
      const { error: updateError } = await supabase
        .from('anime')
        .update(updates)
        .eq('id', anime.id)
        .eq('user_id', user.id)
        .eq('is_watchlist', false)

      if (updateError) throw updateError

      setAnimeList((current) =>
        current.map((item) =>
          item.id === anime.id
            ? { ...item, ...updates }
            : item,
        ),
      )
    } catch (updateError) {
      setError(updateError.message || 'Unable to update anime status.')
    } finally {
      setStatusUpdatingId(null)
    }
  }

  async function updateRating(animeId, rating) {
    if (!user?.id) return

    setRatingUpdatingId(animeId)
    clearMessages()

    const newRating = rating === '' ? null : Number(rating)

    try {
      const { error: updateError } = await supabase
        .from('anime')
        .update({ rating: newRating })
        .eq('id', animeId)
        .eq('user_id', user.id)
        .eq('is_watchlist', false)

      if (updateError) throw updateError

      setAnimeList((current) =>
        current.map((item) =>
          item.id === animeId
            ? { ...item, rating: newRating }
            : item,
        ),
      )
    } catch (updateError) {
      setError(updateError.message || 'Unable to update rating.')
    } finally {
      setRatingUpdatingId(null)
    }
  }

  async function toggleFavourite(anime) {
    if (!user?.id) return

    setFavouriteUpdatingId(anime.id)
    clearMessages()

    const newValue = !anime.is_favourite

    try {
      const { error: updateError } = await supabase
        .from('anime')
        .update({ is_favourite: newValue })
        .eq('id', anime.id)
        .eq('user_id', user.id)
        .eq('is_watchlist', false)

      if (updateError) throw updateError

      setAnimeList((current) =>
        current.map((item) =>
          item.id === anime.id
            ? { ...item, is_favourite: newValue }
            : item,
        ),
      )
    } catch (updateError) {
      setError(updateError.message || 'Unable to update favourite.')
    } finally {
      setFavouriteUpdatingId(null)
    }
  }

  function deleteAnime(anime) {
    setDeleteConfirmation({
      type: 'anime',
      anime,
      title: 'Remove Anime?',
      message: `Are you sure you want to remove "${anime.title}" from your Collection?`,
    })
  }

  function deleteFranchise(franchise) {
    if (!franchise?.anime?.length) return

    const firstAnime = franchise.anime[0]

    setDeleteConfirmation({
      type: 'franchise',
      franchise,
      anime: firstAnime,
      franchiseId: franchise.franchiseId,
      title: 'Remove Entire Franchise?',
      message: `This will remove all ${franchise.anime.length} anime from "${franchise.name}" in your Collection. Watchlist entries will not be removed.`,
    })
  }

  async function confirmDelete() {
    if (!user?.id || !deleteConfirmation) return

    const confirmation = deleteConfirmation
    clearMessages()

    try {
      if (confirmation.type === 'anime') {
        const animeId = confirmation.anime.id

        setDeletingId(animeId)

        const { error: deleteError } = await supabase
          .from('anime')
          .delete()
          .eq('id', animeId)
          .eq('user_id', user.id)
          .eq('is_watchlist', false)

        if (deleteError) throw deleteError

        setAnimeList((current) =>
          current.filter((item) => item.id !== animeId),
        )

        setSuccessMessage('Anime removed from your Collection.')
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

        if (deleteError) throw deleteError

        setAnimeList((current) =>
          current.filter((item) =>
            franchiseId
              ? String(item.franchise_id) !== String(franchiseId)
              : item.id !== anime.id,
          ),
        )

        setExpandedFranchises((current) => {
          const next = { ...current }
          delete next[franchise.id]
          return next
        })

        setSuccessMessage(`"${franchise.name}" removed from your Collection.`)
      }

      setDeleteConfirmation(null)
    } catch (deleteError) {
      console.error('Delete error:', deleteError)
      setError(deleteError.message || 'Unable to remove the selected anime.')
    } finally {
      setDeletingId(null)
      setDeletingFranchiseId(null)
    }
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

    if (!Number.isFinite(nextValue)) {
      setEpisodeDrafts((current) => {
        const next = { ...current }
        delete next[anime.id]
        return next
      })
      return
    }

    if (Math.floor(nextValue) !== watched) {
      updateEpisodes(anime, nextValue)
    }

    setEpisodeDrafts((current) => {
      const next = { ...current }
      delete next[anime.id]
      return next
    })
  }

  function toggleFranchise(franchiseId) {
    setExpandedFranchises((current) => ({
      ...current,
      [franchiseId]: !current[franchiseId],
    }))
  }

  function renderAnimeCard(anime) {
    const watched = Number(anime.episodes_watched) || 0
    const total = Number(anime.total_episodes) || 0
    const progress = getProgress(anime)

    const draft =
      episodeDrafts[anime.id] !== undefined
        ? episodeDrafts[anime.id]
        : String(watched)

    return (
      <article
        key={anime.id}
        className="group min-w-0 overflow-hidden rounded-xl border border-white/8 bg-linear-to-b from-[#191919] to-[#101010] transition duration-300 hover:-translate-y-1 hover:border-red-500/35 hover:shadow-xl hover:shadow-red-950/15"
      >
        <div className="relative aspect-3/4 overflow-hidden bg-[#171717]">
          <button
            type="button"
            onClick={() => navigate(`/anime/${anime.anilist_id}`)}
            title="View anime details"
            className="absolute inset-0 z-0 h-full w-full"
          >
            {anime.image_url ? (
              <img
                src={anime.image_url}
                alt={anime.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                loading="lazy"
              />
            ) : (
              <div className="flex items-center justify-center text-gray-600">
                <Tv size={32} />
              </div>
            )}
          </button>

          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/95 via-transparent to-black/35" />

          <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-black/70 px-2 py-1 text-[9px] font-semibold text-gray-200 backdrop-blur-sm">
            {anime.anime_type || 'Anime'}
          </span>

          {anime.rating && (
            <span className="pointer-events-none absolute right-2 top-2 flex items-center gap-1 rounded bg-black/70 px-2 py-1 text-[10px] font-semibold text-yellow-400 backdrop-blur-sm">
              <Star size={10} className="fill-yellow-400" />
              {anime.rating}/10
            </span>
          )}

          <button
            type="button"
            onClick={() => toggleFavourite(anime)}
            disabled={favouriteUpdatingId === anime.id}
            title={anime.is_favourite ? 'Remove favourite' : 'Add to favourites'}
            aria-label={anime.is_favourite ? 'Remove favourite' : 'Add to favourites'}
            className="absolute left-2 top-2 z-10 rounded-lg border border-white/10 bg-black/60 p-2 text-white backdrop-blur-sm transition hover:bg-red-600 disabled:opacity-50"
          >
            {favouriteUpdatingId === anime.id ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Heart
                size={13}
                className={
                  anime.is_favourite
                    ? 'fill-red-500 text-red-500'
                    : ''
                }
              />
            )}
          </button>
        </div>

        <div className="space-y-3 p-3">
          <div className="flex items-start justify-between gap-2">
            <h3
              className="min-h-9 min-w-0 text-xs font-semibold leading-4 text-white"
              title={anime.title}
            >
              <span className="line-clamp-2">{anime.title}</span>
            </h3>

            <button
              type="button"
              onClick={() => deleteAnime(anime)}
              disabled={deletingId === anime.id}
              title="Remove anime"
              aria-label={`Remove ${anime.title}`}
              className="shrink-0 rounded-md p-1 text-gray-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
            >
              {deletingId === anime.id ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Trash2 size={13} />
              )}
            </button>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-[10px]">
              <span className="text-gray-500">Episode progress</span>
              <span className="font-medium text-gray-300">
                {watched}/{total || '?'}
              </span>
            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-linear-to-r from-red-700 to-red-400 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`episodes-${anime.id}`}
              className="text-[10px] text-gray-500"
            >
              Watched episodes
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
                  if (event.key === 'Enter') event.currentTarget.blur()
                }}
                className="collection-themed-input w-14 rounded-md border px-1.5 py-1.5 text-center text-xs outline-none focus:border-red-500"
              />

              {updatingId === anime.id && (
                <Loader2 size={12} className="animate-spin text-red-400" />
              )}
            </div>
          </div>

          <div className="relative">
            <select
              aria-label={`Status for ${anime.title}`}
              value={anime.status || 'Planning'}
              disabled={statusUpdatingId === anime.id}
              onChange={(event) =>
                updateStatus(anime, event.target.value)
              }
              className="collection-themed-control w-full appearance-none rounded-md border px-2.5 py-2 pr-8 text-xs outline-none transition focus:border-red-500 disabled:opacity-50"
            >
              {ANIME_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            {statusUpdatingId === anime.id ? (
              <Loader2
                size={12}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 animate-spin text-red-400"
              />
            ) : (
              <ChevronDown
                size={13}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500"
              />
            )}
          </div>

          <div className="flex items-center justify-between border-t border-white/6 pt-2">
            <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
              <Star size={11} className="fill-yellow-400 text-yellow-400" />
              Your rating
            </div>

            <select
              aria-label={`Rating for ${anime.title}`}
              value={anime.rating ?? ''}
              disabled={ratingUpdatingId === anime.id}
              onChange={(event) =>
                updateRating(anime.id, event.target.value)
              }
              className="collection-themed-control max-w-20 rounded-md border px-2 py-1.5 text-xs outline-none focus:border-red-500 disabled:opacity-50"
            >
              <option value="">Not rated</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((rating) => (
                <option key={rating} value={rating}>
                  {rating}/10
                </option>
              ))}
            </select>
          </div>

          {anime.status === 'Completed' && (
            <div className="flex items-center gap-1.5 text-[10px] font-medium text-green-400">
              <Check size={12} />
              Completed
            </div>
          )}
        </div>
      </article>
    )
  }

  if (loading) {
    return (
      <div className="collection-page min-h-screen pb-10">
        <style>{COLLECTION_THEME_STYLES}</style>
        <CollectionSkeleton />
      </div>
    )
  }

  return (
    <div className="collection-page min-h-screen space-y-6 pb-10">
      <style>{COLLECTION_THEME_STYLES}</style>

      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-red-400">
            <Library size={17} />
            <span className="text-[11px] font-bold uppercase tracking-[0.2em]">
              Your personal library
            </span>
          </div>

          <h1 className="collection-themed-text text-2xl font-bold tracking-tight sm:text-3xl">
            My Collection
          </h1>

          <p className="collection-themed-muted mt-1 text-sm">
            Keep track of the anime you have saved.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/explore')}
          className="inline-flex min-h-10 w-fit items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-red-500 active:scale-[0.98]"
        >
          <Plus size={15} />
          Add Anime
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>

          <button
            type="button"
            onClick={() => setError('')}
            className="shrink-0 text-red-300 hover:text-white"
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-lg border border-green-500/20 bg-green-500/10 px-4 py-3 text-xs text-green-300"
        >
          <div className="flex items-start gap-2">
            <Check size={15} className="mt-0.5 shrink-0" />
            <span>{successMessage}</span>
          </div>

          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="shrink-0 text-green-300 hover:text-white"
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total Anime', value: stats.total, icon: Library, color: 'text-white' },
          { label: 'Watching', value: stats.watching, icon: Play, color: 'text-red-400' },
          { label: 'Completed', value: stats.completed, icon: Check, color: 'text-green-400' },
          { label: 'Planning', value: stats.planning, icon: Film, color: 'text-blue-400' },
        ].map((stat) => {
          const Icon = stat.icon

          return (
            <div
              key={stat.label}
              className="collection-themed-surface rounded-xl border bg-linear-to-br from-white/7 to-white/2 p-3.5 transition hover:border-red-500/25"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="collection-themed-muted text-[11px]">{stat.label}</p>
                <Icon size={15} className={stat.color} />
              </div>

              <p className={`mt-2 text-2xl font-bold ${stat.color}`}>
                {stat.value}
              </p>
            </div>
          )
        })}
      </div>

      <div className="relative">
        <Search
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
        />

        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search your collection..."
          aria-label="Search your collection"
          className="collection-themed-input w-full rounded-lg border py-3 pl-9 pr-10 text-xs outline-none transition focus:border-red-500/60"
        />

        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-red-500"
            title="Clear search"
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="collection-themed-surface inline-flex max-w-full rounded-lg border p-1">
          <button
            type="button"
            onClick={() => setViewMode('anime')}
            aria-pressed={viewMode === 'anime'}
            className={`flex items-center gap-2 rounded-md px-3 py-2.5 text-[11px] font-semibold transition sm:px-4 ${
              viewMode === 'anime'
                ? 'bg-red-600 text-white shadow-lg shadow-red-950/30'
                : 'collection-themed-muted hover:text-red-500'
            }`}
          >
            <Library size={14} />
            Anime
          </button>

          <button
            type="button"
            onClick={() => setViewMode('franchise')}
            aria-pressed={viewMode === 'franchise'}
            className={`flex items-center gap-2 rounded-md px-3 py-2.5 text-[11px] font-semibold transition sm:px-4 ${
              viewMode === 'franchise'
                ? 'bg-red-600 text-white shadow-lg shadow-red-950/30'
                : 'collection-themed-muted hover:text-red-500'
            }`}
          >
            <Layers size={14} />
            Franchises
          </button>
        </div>

        {viewMode === 'franchise' && (
          <span className="collection-themed-subtle text-[10px]">
            {franchises.length} groups
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <SlidersHorizontal
          size={15}
          className="shrink-0 text-gray-500"
        />

        {FILTERS.map((item) => (
          <button
            type="button"
            key={item}
            onClick={() => setFilter(item)}
            aria-pressed={filter === item}
            className={`shrink-0 rounded-lg px-3 py-2 text-[11px] font-medium transition ${
              filter === item
                ? 'bg-red-600 text-white shadow-lg shadow-red-950/30'
                : 'collection-themed-control border hover:border-red-500/40 hover:text-red-500'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {loadError ? (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-red-500/20 bg-red-500/5 px-5 text-center">
          <AlertCircle size={28} className="mb-3 text-red-400" />

          <h2 className="collection-themed-text text-base font-semibold">
            Couldn't load your collection
          </h2>

          <p className="collection-themed-muted mt-2 max-w-sm text-xs leading-5">
            {loadError}
          </p>

          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-red-500"
          >
            <RefreshCw size={14} />
            Try Again
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-col justify-between gap-3 border-b pb-3 sm:flex-row sm:items-center" style={{ borderColor: 'var(--collection-border)' }}>
            <h2 className="collection-themed-text text-sm font-semibold">
              {viewMode === 'anime' ? 'Your Anime' : 'Your Franchises'}

              <span className="collection-themed-subtle ml-2 text-xs font-normal">
                {viewMode === 'anime'
                  ? `${filteredAnime.length} titles`
                  : `${franchises.length} groups`}
              </span>
            </h2>

            <div className="flex flex-wrap items-center gap-3">
              <span className="collection-themed-subtle text-[10px]">
                {filter === 'All' ? 'All statuses' : filter}
              </span>

              {viewMode === 'franchise' && (
                <button
                  type="button"
                  onClick={openCreateFranchiseModal}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2.5 text-[10px] font-semibold text-white transition hover:bg-red-500"
                >
                  <Plus size={13} />
                  New Franchise
                </button>
              )}
            </div>
          </div>

          {viewMode === 'anime' && (
            filteredAnime.length === 0 ? (
              <div className="collection-themed-surface flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed px-4 text-center">
                <Library size={28} className="mb-4 text-red-400" />

                <h2 className="collection-themed-text text-base font-semibold">
                  {animeList.length === 0
                    ? 'Your collection is empty'
                    : 'No anime found'}
                </h2>

                <p className="collection-themed-muted mt-2 max-w-sm text-xs leading-5">
                  {animeList.length === 0
                    ? 'Explore anime and add the titles you want to track.'
                    : 'Try changing your search or status filter.'}
                </p>

                {animeList.length === 0 && (
                  <button
                    type="button"
                    onClick={() => navigate('/explore')}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-red-500"
                  >
                    <Plus size={14} />
                    Explore Anime
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {filteredAnime.map(renderAnimeCard)}
              </div>
            )
          )}

          {viewMode === 'franchise' && (
            franchises.length === 0 ? (
              <div className="collection-themed-surface flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed px-4 text-center">
                <FolderOpen size={30} className="mb-4 text-red-400" />

                <h2 className="collection-themed-text text-base font-semibold">
                  No franchise groups found
                </h2>

                <p className="collection-themed-muted mt-2 max-w-sm text-xs leading-5">
                  Add anime to your collection and organize related entries into franchises.
                </p>

                <button
                  type="button"
                  onClick={openCreateFranchiseModal}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-red-500"
                >
                  <Plus size={14} />
                  Create Franchise
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {franchises.map((franchise) => {
                  const isExpanded = Boolean(
                    expandedFranchises[franchise.id],
                  )

                  const allAnime = franchise.anime
                  const visibleAnime = franchise.visibleAnime

                  const mainAnime = getMainFranchiseAnime(allAnime)

                  const watchingCount = allAnime.filter(
                    (anime) => anime.status === 'Watching',
                  ).length

                  const completedCount = allAnime.filter(
                    (anime) => anime.status === 'Completed',
                  ).length

                  const totalEpisodes = allAnime.reduce(
                    (sum, anime) =>
                      sum + (Number(anime.total_episodes) || 0),
                    0,
                  )

                  const watchedEpisodes = allAnime.reduce(
                    (sum, anime) =>
                      sum + (Number(anime.episodes_watched) || 0),
                    0,
                  )

                  const overallProgress =
                    totalEpisodes > 0
                      ? Math.min(
                          100,
                          (watchedEpisodes / totalEpisodes) * 100,
                        )
                      : 0

                  return (
                    <section
                      key={franchise.id}
                      className="collection-franchise-card overflow-hidden rounded-xl border transition hover:border-red-500/35"
                    >
                      <button
                        type="button"
                        onClick={() => toggleFranchise(franchise.id)}
                        aria-expanded={isExpanded}
                        className="collection-franchise-toggle flex w-full items-center gap-3 p-3 text-left transition sm:gap-4 sm:p-3.5"
                      >
                        <div className="collection-franchise-poster h-20 w-16 shrink-0 overflow-hidden rounded-lg border sm:h-24 sm:w-18">
                          {mainAnime?.image_url ? (
                            <img
                              src={mainAnime.image_url}
                              alt={`${franchise.name} main anime`}
                              loading="lazy"
                            />
                          ) : (
                            <div className="collection-franchise-poster-fallback flex h-full items-center justify-center">
                              <Film size={23} />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md border border-red-500/20 bg-red-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-red-400">
                              Franchise
                            </span>

                            <span className="collection-franchise-subtle text-[10px]">
                              {allAnime.length}{' '}
                              {allAnime.length === 1 ? 'entry' : 'entries'}
                            </span>
                          </div>

                          <h3 className="collection-franchise-title mt-1.5 line-clamp-1 text-sm font-bold sm:text-base">
                            {franchise.name}
                          </h3>

                          <div className="collection-franchise-muted mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px]">
                            <span>{watchingCount} Watching</span>
                            <span>{completedCount} Completed</span>
                            <span>
                              {watchedEpisodes}/{totalEpisodes || '?'} Episodes
                            </span>
                          </div>

                          <div className="mt-2 flex items-center gap-2">
                            <div className="collection-franchise-progress-track h-1.5 min-w-0 flex-1 overflow-hidden rounded-full">
                              <div
                                className="h-full rounded-full bg-linear-to-r from-red-700 to-red-400 transition-all"
                                style={{ width: `${overallProgress}%` }}
                              />
                            </div>

                            <span className="collection-franchise-muted w-8 shrink-0 text-right text-[9px] font-medium">
                              {Math.round(overallProgress)}%
                            </span>
                          </div>
                        </div>

                        <div className="collection-franchise-expand-control flex shrink-0 flex-col items-center justify-center gap-1">
                          {isExpanded ? (
                            <ChevronDown size={18} />
                          ) : (
                            <ChevronRight size={18} />
                          )}

                          <span className="hidden text-[9px] sm:block">
                            {isExpanded ? 'Collapse' : 'View'}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="collection-franchise-expanded border-t p-3 sm:p-4">
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="collection-franchise-panel-heading flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                              <Clapperboard size={13} />
                              Anime in this franchise
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {franchise.franchiseId && (
                                <button
                                  type="button"
                                  onClick={() => openAddAnimeModal(franchise)}
                                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2.5 text-[10px] font-semibold text-white transition hover:bg-red-500"
                                >
                                  <Plus size={12} />
                                  Add Anime
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => deleteFranchise(franchise)}
                                disabled={
                                  deletingFranchiseId === franchise.id
                                }
                                className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-[10px] font-semibold text-red-500 transition hover:bg-red-500/20 disabled:opacity-50"
                              >
                                {deletingFranchiseId === franchise.id ? (
                                  <Loader2 size={12} className="animate-spin" />
                                ) : (
                                  <Trash2 size={12} />
                                )}
                                Remove All
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                            {visibleAnime.map((anime) => (
                              <div
                                key={anime.id}
                                className="collection-franchise-anime-card group min-w-0 overflow-hidden rounded-lg border"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigate(`/anime/${anime.anilist_id}`)
                                  }
                                  className="collection-franchise-anime-poster relative block aspect-3/4 w-full overflow-hidden"
                                >
                                  {anime.image_url ? (
                                    <img
                                      src={anime.image_url}
                                      alt={anime.title}
                                      loading="lazy"
                                      className="transition duration-300 group-hover:scale-105"
                                    />
                                  ) : (
                                    <div className="collection-franchise-anime-fallback flex h-full items-center justify-center">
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
                                    <span className="collection-franchise-anime-subtle truncate text-[9px]">
                                      {anime.relation_type ||
                                        anime.anime_type ||
                                        'Anime'}
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() => deleteAnime(anime)}
                                      disabled={
                                        deletingId === anime.id ||
                                        deletingFranchiseId === franchise.id
                                      }
                                      title="Remove this anime only"
                                      aria-label={`Remove ${anime.title}`}
                                      className="collection-franchise-anime-subtle rounded p-1 transition hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
                                    >
                                      {deletingId === anime.id ? (
                                        <Loader2 size={12} className="animate-spin" />
                                      ) : (
                                        <Trash2 size={12} />
                                      )}
                                    </button>
                                  </div>

                                  <div className="collection-franchise-anime-info flex items-center justify-between text-[9px]">
                                    <span>
                                      {Number(anime.episodes_watched) || 0}/
                                      {Number(anime.total_episodes) || '?'} eps
                                    </span>

                                    <span>
                                      {Math.round(getProgress(anime))}%
                                    </span>
                                  </div>

                                  <div className="collection-franchise-progress-track h-1 overflow-hidden rounded-full">
                                    <div
                                      className="h-full rounded-full bg-red-500"
                                      style={{
                                        width: `${getProgress(anime)}%`,
                                      }}
                                    />
                                  </div>

                                  <div className="flex items-center justify-between gap-1">
                                    <span className="collection-franchise-anime-subtle truncate text-[9px]">
                                      {anime.status || 'Planning'}
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        navigate(`/anime/${anime.anilist_id}`)
                                      }
                                      className="text-[9px] font-semibold text-red-500 transition hover:text-red-400"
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
            )
          )}
        </>
      )}

      {/* Add anime / create franchise modal */}
      {franchiseModal && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
          onClick={closeFranchiseModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-franchise-anime-title"
            className="max-h-[92vh] w-full max-w-xl animate-[deletePopup_0.25s_ease-out] overflow-hidden rounded-2xl border border-white/10 bg-[#171717] shadow-2xl shadow-black/60"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/8 p-4 sm:p-5">
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-2 text-red-400">
                  <FolderOpen size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">
                    Franchise Collection
                  </span>
                </div>

                <h2
                  id="add-franchise-anime-title"
                  className="text-base font-bold text-white sm:text-lg"
                >
                  {franchiseModal.type === 'existing'
                    ? 'Add Anime to Franchise'
                    : 'Create New Franchise'}
                </h2>

                <p className="mt-1 text-[11px] text-gray-500">
                  {franchiseModal.type === 'existing'
                    ? `Adding anime to ${franchiseModal.franchiseName}`
                    : 'Choose a name and select the anime to add.'}
                </p>
              </div>

              <button
                type="button"
                onClick={closeFranchiseModal}
                disabled={addingAnime}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                aria-label="Close popup"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[calc(92vh-85px)] space-y-4 overflow-y-auto p-4 sm:p-5">
              {franchiseModal.type === 'new' && (
                <div>
                  <label
                    htmlFor="new-franchise-name"
                    className="mb-2 block text-xs font-semibold text-gray-300"
                  >
                    Franchise Name
                  </label>

                  <input
                    id="new-franchise-name"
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

              <div className="space-y-2">
                <label
                  htmlFor="franchise-anime-search"
                  className="block text-xs font-semibold text-gray-300"
                >
                  Search AniList
                </label>

                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    id="franchise-anime-search"
                    type="text"
                    value={animeSearch}
                    onChange={(event) => {
                      setAnimeSearch(event.target.value)
                      setAnimeSearchResults([])
                      setSearchingAnime(false)
                      setError('')
                    }}
                    placeholder="Search by anime title..."
                    autoComplete="off"
                    className="w-full rounded-lg border border-white/10 bg-[#222] py-3 pl-9 pr-10 text-xs text-white outline-none transition placeholder:text-gray-500 focus:border-red-500"
                  />

                  {searchingAnime ? (
                    <Loader2
                      size={15}
                      className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-red-400"
                    />
                  ) : animeSearch ? (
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
                  ) : null}
                </div>

                <p className="text-[10px] text-gray-500">
                  Search results appear automatically as you type.
                </p>
              </div>

              {animeSearch.trim().length >= 2 && (
                <div className="space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    {searchingAnime
                      ? 'Searching AniList...'
                      : `Search results (${animeSearchResults.length})`}
                  </p>

                  {searchingAnime && animeSearchResults.length === 0 ? (
                    <div className="space-y-2">
                      {[1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className="flex animate-pulse items-center gap-3 rounded-lg border border-white/8 bg-white/3 p-2.5"
                        >
                          <div className="h-16 w-12 rounded-md bg-white/10" />
                          <div className="flex-1 space-y-2">
                            <div className="h-3 w-3/4 rounded bg-white/10" />
                            <div className="h-2 w-1/2 rounded bg-white/10" />
                          </div>
                          <div className="h-8 w-16 rounded bg-white/10" />
                        </div>
                      ))}
                    </div>
                  ) : !searchingAnime && animeSearchResults.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-white/10 px-4 py-7 text-center">
                      <Search
                        size={22}
                        className="mx-auto mb-2 text-gray-600"
                      />
                      <p className="text-xs text-gray-400">
                        No anime found. Try another search.
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                      {animeSearchResults.map((anime) => {
                        const title = getAnimeTitle(anime)

                        const alreadyAdded = animeList.some(
                          (item) =>
                            Number(item.anilist_id) === Number(anime.id),
                        )

                        const isSelected = selectedAnime.some(
                          (item) =>
                            Number(item.id) === Number(anime.id),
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
                              {getAnimeImage(anime) ? (
                                <img
                                  src={getAnimeImage(anime)}
                                  alt={title}
                                  className="h-full w-full object-cover"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center">
                                  <Film size={16} className="text-gray-600" />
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
                              disabled={alreadyAdded || addingAnime}
                              className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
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
                                ? 'In Collection'
                                : isSelected
                                  ? 'Selected'
                                  : 'Select'}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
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
                </div>
              )}

              <p className="text-[10px] leading-5 text-gray-500">
                Only the anime you select will be added. Other seasons,
                movies, OVAs and specials will never be added automatically.
                Anime already saved in either list will be skipped.
              </p>

              {selectedAnime.length > 0 && (
                <div className="sticky bottom-0 border-t border-white/10 bg-[#171717] pt-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-white">
                        {selectedAnime.length} Selected
                      </p>
                      <p className="mt-1 text-[10px] text-gray-500">
                        Only these titles will be added.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={clearAnimeSelection}
                      disabled={addingAnime}
                      className="shrink-0 text-xs font-semibold text-red-400 transition hover:text-red-300 disabled:opacity-50"
                    >
                      Clear
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => addAnimeToFranchise(selectedAnime)}
                    disabled={
                      addingAnime ||
                      (franchiseModal.type === 'new' &&
                        !newFranchiseName.trim())
                    }
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {addingAnime ? (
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

      {/* Delete confirmation */}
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
                disabled={
                  deletingId !== null ||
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
                  disabled={
                    deletingId !== null ||
                    deletingFranchiseId !== null
                  }
                  className="min-h-10 flex-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={
                    deletingId !== null ||
                    deletingFranchiseId !== null
                  }
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingId !== null ||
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

export default MyCollection
