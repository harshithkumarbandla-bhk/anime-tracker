
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Star,
  Tv,
  Loader2,
  PlayCircle,
  AlertCircle,
  Film,
  ExternalLink,
  Bookmark,
  Check,
  Plus,
  X,
  FolderOpen,
  Trophy,
} from 'lucide-react'

import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

const ANILIST_API = 'https://graphql.anilist.co'

const DETAILS_QUERY = `
  query ($id: Int) {
    Media(id: $id, type: ANIME) {
      id
      title {
        romaji
        english
        native
      }
      description(asHtml: false)
      coverImage {
        extraLarge
        large
      }
      bannerImage
      episodes
      averageScore
      genres
      season
      seasonYear
      format
      status
      source
      duration
      countryOfOrigin
      startDate {
        year
        month
        day
      }
      endDate {
        year
        month
        day
      }
      studios(isMain: true) {
        nodes {
          name
        }
      }
      relations {
        edges {
          relationType(version: 2)
          node {
            id
            type
            title {
              english
              romaji
            }
            coverImage {
              large
            }
            format
            episodes
            seasonYear
            startDate {
              year
            }
          }
        }
      }
    }
  }
`

const FRANCHISE_QUERY = `
  query ($id: Int) {
    Media(id: $id, type: ANIME) {
      id
      title {
        english
        romaji
      }
      coverImage {
        large
      }
      format
      episodes
      seasonYear
      startDate {
        year
      }
      relations {
        edges {
          relationType(version: 2)
          node {
            id
            type
            title {
              english
              romaji
            }
            coverImage {
              large
            }
            format
            episodes
            seasonYear
            startDate {
              year
            }
          }
        }
      }
    }
  }
`

function getTitle(anime) {
  return anime?.title?.english || anime?.title?.romaji || 'Unknown Anime'
}

function formatDate(date) {
  if (!date?.year) return 'Unknown'

  const months = [
    'January', 'February', 'March', 'April',
    'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December',
  ]

  const parts = []

  if (date.day) parts.push(date.day)
  if (date.month) parts.push(months[date.month - 1])

  parts.push(date.year)

  return parts.join(' ')
}

function cleanDescription(description) {
  if (!description) return ''

  return description
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .trim()
}

function formatRelation(relation) {
  if (!relation) return 'Related Anime'

  return relation
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

async function fetchFranchiseEntries(anime) {
  const entries = new Map()
  const visited = new Set([anime.id])

  entries.set(anime.id, {
    ...anime,
    relationType: 'MAIN',
  })

  let queue = (anime.relations?.edges || [])
    .filter((edge) => edge.node?.type === 'ANIME')
    .map((edge) => ({
      ...edge.node,
      relationType: edge.relationType,
    }))

  let depth = 0

  while (queue.length > 0 && depth < 3 && entries.size < 40) {
    const currentBatch = []
    const batchIds = new Set()

    for (const item of queue) {
      if (!item?.id || visited.has(item.id) || batchIds.has(item.id)) {
        continue
      }

      if (entries.size + currentBatch.length >= 40) break

      visited.add(item.id)
      batchIds.add(item.id)
      currentBatch.push(item)
    }

    if (currentBatch.length === 0) break

    currentBatch.forEach((item) => entries.set(item.id, item))

    if (depth >= 2) break

    const responses = await Promise.allSettled(
      currentBatch.map(async (item) => {
        const response = await fetch(ANILIST_API, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            query: FRANCHISE_QUERY,
            variables: { id: item.id },
          }),
        })

        if (!response.ok) {
          throw new Error('Unable to load related anime.')
        }

        const result = await response.json()

        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'AniList error.')
        }

        return result.data?.Media?.relations?.edges || []
      }),
    )

    const nextQueue = []

    responses.forEach((result) => {
      if (result.status !== 'fulfilled') return

      result.value.forEach((edge) => {
        const related = edge.node

        if (
          related?.type === 'ANIME' &&
          !visited.has(related.id) &&
          !nextQueue.some((item) => item.id === related.id)
        ) {
          nextQueue.push({
            ...related,
            relationType: edge.relationType,
          })
        }
      })
    })

    queue = nextQueue
    depth++
  }

  return Array.from(entries.values())
}

function getFranchiseInfo(anime, entries) {
  if (!anime) {
    return {
      franchise_id: null,
      franchise_name: null,
      relation_type: 'RELATED',
    }
  }

  const ancestors = entries.filter(
    (entry) =>
      entry.id !== anime.id &&
      ['PREQUEL', 'PARENT'].includes(entry.relationType),
  )

  const root = ancestors.length > 0
    ? [...ancestors].sort((a, b) => {
        const yearA = a.startDate?.year || a.seasonYear || Infinity
        const yearB = b.startDate?.year || b.seasonYear || Infinity

        if (yearA !== yearB) return yearA - yearB
        return a.id - b.id
      })[0]
    : anime

  return {
    franchise_id: `anilist-${root.id}`,
    franchise_name: getTitle(root),
    relation_type:
      anime.id === root.id
        ? 'MAIN'
        : entries.find((entry) => entry.id === anime.id)?.relationType || 'RELATED',
  }
}

/* ---------------- THEME STYLES ---------------- */

function AnimeDetailsStyles() {
  return (
    <style>{`
      .anime-details-page {
        --ad-surface: #0e0f14;
        --ad-raised: #17181f;
        --ad-border: rgba(255,255,255,.09);
        --ad-text: #f4f4f5;
        --ad-muted: #a1a1aa;
        --ad-subtle: #71717a;
        --ad-soft: rgba(255,255,255,.045);
        --ad-accent: #ff303a;
        --ad-accent-soft: rgba(229,9,20,.11);
        --ad-skeleton: #24252d;
        --ad-highlight: #383943;
        color: var(--ad-text);
      }

      html[data-theme="light"] .anime-details-page {
        --ad-surface: #ffffff;
        --ad-raised: #f0f1f4;
        --ad-border: rgba(15,23,42,.11);
        --ad-text: #18181b;
        --ad-muted: #52525b;
        --ad-subtle: #71717a;
        --ad-soft: rgba(15,23,42,.045);
        --ad-accent: #dc1825;
        --ad-accent-soft: rgba(220,24,37,.08);
        --ad-skeleton: #e4e5e9;
        --ad-highlight: #f5f5f7;
      }

      html[data-theme="red"] .anime-details-page {
        --ad-surface: #210d10;
        --ad-raised: #2b1115;
        --ad-border: rgba(255,110,110,.15);
        --ad-text: #fff1f1;
        --ad-muted: #d0a6a8;
        --ad-subtle: #a77e81;
        --ad-soft: rgba(255,100,100,.055);
        --ad-accent: #ff4651;
        --ad-accent-soft: rgba(255,50,65,.13);
        --ad-skeleton: #391a1e;
        --ad-highlight: #54252b;
      }

      .ad-surface { background: var(--ad-surface); border-color: var(--ad-border); }
      .ad-raised { background: var(--ad-raised); }
      .ad-text { color: var(--ad-text); }
      .ad-muted { color: var(--ad-muted); }
      .ad-subtle { color: var(--ad-subtle); }
      .ad-border { border-color: var(--ad-border); }
      .ad-soft { background: var(--ad-soft); }

      .ad-skeleton {
        position: relative;
        overflow: hidden;
        background: var(--ad-skeleton);
        border-radius: 8px;
      }

      .ad-skeleton::after {
        content: "";
        position: absolute;
        inset: 0;
        transform: translateX(-100%);
        background: linear-gradient(90deg, transparent, var(--ad-highlight), transparent);
        animation: adShimmer 1.5s infinite;
      }

      @keyframes adShimmer {
        100% { transform: translateX(100%); }
      }

      .ad-hero {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        background: var(--ad-surface);
      }

      .ad-hero-overlay {
        position: absolute;
        inset: 0;
        z-index: -1;
        background: linear-gradient(90deg, rgba(8,9,13,.96), rgba(8,9,13,.82) 55%, rgba(8,9,13,.56));
      }

      html[data-theme="light"] .ad-hero-overlay {
        background: linear-gradient(90deg, rgba(255,255,255,.97), rgba(255,255,255,.91) 55%, rgba(255,255,255,.77));
      }

      html[data-theme="red"] .ad-hero-overlay {
        background: linear-gradient(90deg, rgba(22,8,9,.97), rgba(22,8,9,.88) 55%, rgba(22,8,9,.68));
      }

      .ad-primary-button {
        background: linear-gradient(110deg, #e50914, #a5000a);
        color: white;
      }

      .ad-primary-button:hover { filter: brightness(1.12); }
      .ad-card { background: var(--ad-soft); border: 1px solid var(--ad-border); }
      .ad-card:hover { border-color: var(--ad-accent); }
      .ad-tag { color: var(--ad-accent); background: var(--ad-accent-soft); border: 1px solid var(--ad-border); }

      .ad-modal-backdrop {
        background: rgba(0,0,0,.72);
        backdrop-filter: blur(8px);
      }

      @media (prefers-reduced-motion: reduce) {
        .ad-skeleton::after { animation: none; }
      }
    `}</style>
  )
}

/* ---------------- SKELETON ---------------- */

function SkeletonBlock({ className = '' }) {
  return <div className={`ad-skeleton ${className}`} />
}

function AnimeDetailsSkeleton() {
  return (
    <div className="anime-details-page min-w-0 space-y-5 pb-10 sm:space-y-7">
      <AnimeDetailsStyles />

      <SkeletonBlock className="h-10 w-24 rounded-lg" />

      <section className="ad-surface overflow-hidden rounded-2xl border p-4 sm:p-7 md:p-9">
        <div className="grid gap-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6">
          <SkeletonBlock className="mx-auto aspect-3/4 w-36 rounded-xl sm:mx-0 sm:w-full" />

          <div className="flex min-w-0 flex-col justify-center gap-4">
            <div className="flex gap-2">
              <SkeletonBlock className="h-6 w-20" />
              <SkeletonBlock className="h-6 w-14" />
              <SkeletonBlock className="h-6 w-16" />
            </div>
            <SkeletonBlock className="h-9 w-4/5 max-w-lg" />
            <SkeletonBlock className="h-4 w-2/3 max-w-sm" />
            <SkeletonBlock className="h-4 w-1/2 max-w-xs" />
            <div className="flex flex-wrap gap-3">
              <SkeletonBlock className="h-5 w-20" />
              <SkeletonBlock className="h-5 w-24" />
              <SkeletonBlock className="h-5 w-24" />
            </div>
            <SkeletonBlock className="h-9 w-44 rounded-lg" />
            <div className="grid gap-2 sm:flex sm:flex-wrap">
              <SkeletonBlock className="h-11 w-full rounded-lg sm:w-48" />
              <SkeletonBlock className="h-11 w-full rounded-lg sm:w-48" />
            </div>
          </div>
        </div>
      </section>

      <section className="ad-surface overflow-hidden rounded-2xl border">
        <div className="flex items-center gap-3 border-b ad-border px-4 py-4 sm:px-5">
          <SkeletonBlock className="h-10 w-10 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2">
            <SkeletonBlock className="h-4 w-44 max-w-full" />
            <SkeletonBlock className="h-3 w-64 max-w-full" />
          </div>
          <SkeletonBlock className="h-6 w-16 rounded-md" />
        </div>
        <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 sm:p-4 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="ad-card overflow-hidden rounded-xl p-2">
              <SkeletonBlock className="aspect-3/4 w-full rounded-lg" />
              <SkeletonBlock className="mt-3 h-4 w-4/5" />
              <SkeletonBlock className="mt-2 h-3 w-1/2" />
              <SkeletonBlock className="mt-3 h-9 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </section>

      <section className="ad-surface rounded-2xl border p-4 sm:p-5">
        <SkeletonBlock className="mb-5 h-5 w-24" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <SkeletonBlock key={index} className="h-8 w-20 rounded-full" />
          ))}
        </div>
      </section>

      <section className="ad-surface rounded-2xl border p-4 sm:p-5">
        <SkeletonBlock className="mb-5 h-5 w-28" />
        <div className="space-y-3">
          <SkeletonBlock className="h-3 w-full" />
          <SkeletonBlock className="h-3 w-full" />
          <SkeletonBlock className="h-3 w-11/12" />
          <SkeletonBlock className="h-3 w-4/5" />
        </div>
      </section>

      <section className="ad-surface rounded-2xl border p-4 sm:p-5">
        <SkeletonBlock className="mb-6 h-5 w-40" />
        <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 12 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <SkeletonBlock className="h-3 w-16" />
              <SkeletonBlock className="h-4 w-28 max-w-full" />
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

/* ---------------- FRANCHISE MODAL ---------------- */

function AddToFranchiseModal({
  open,
  onClose,
  franchises,
  franchisesLoading,
  newFranchiseName,
  setNewFranchiseName,
  onSelectFranchise,
  onCreateFranchise,
  saving,
}) {
  if (!open) return null

  return (
    <div
      className="ad-modal-backdrop fixed inset-0 z-100 flex items-center justify-center overflow-y-auto p-3 sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose()
      }}
    >
      <div className="ad-surface my-auto w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl">
        <div className="flex items-center justify-between border-b ad-border px-4 py-4 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="ad-tag flex h-10 w-10 items-center justify-center rounded-xl">
              <FolderOpen size={19} />
            </div>
            <div>
              <h2 className="ad-text text-sm font-bold">Add to Franchise</h2>
              <p className="ad-subtle mt-1 text-[11px]">
                Choose a Watchlist franchise or create one.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="ad-soft ad-muted flex h-9 w-9 items-center justify-center rounded-lg transition hover:text-red-500 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-5 overflow-y-auto p-4 sm:p-5">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="ad-text text-xs font-bold">Existing franchises</h3>
              <span className="ad-subtle text-[10px]">
                {franchises.length} available
              </span>
            </div>

            {franchisesLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="ad-card flex items-center gap-3 rounded-xl p-3">
                    <SkeletonBlock className="h-10 w-10 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <SkeletonBlock className="h-3 w-2/3" />
                      <SkeletonBlock className="h-2.5 w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : franchises.length > 0 ? (
              <div className="space-y-2">
                {franchises.map((franchise) => (
                  <button
                    key={franchise.key}
                    type="button"
                    onClick={() => onSelectFranchise(franchise)}
                    disabled={saving}
                    className="ad-card flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:border-red-500/50 disabled:opacity-50"
                  >
                    <div className="ad-tag flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                      <Film size={17} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="ad-text truncate text-xs font-bold">
                        {franchise.name}
                      </p>
                      <p className="ad-subtle mt-1 text-[10px]">
                        {franchise.count} {franchise.count === 1 ? 'anime' : 'anime entries'} in Watchlist
                      </p>
                    </div>
                    <span className="ad-muted text-xs">Select</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="ad-soft rounded-xl border ad-border px-4 py-6 text-center">
                <FolderOpen size={25} className="ad-subtle mx-auto" />
                <p className="ad-text mt-2 text-xs font-semibold">
                  No existing Watchlist franchises
                </p>
                <p className="ad-subtle mt-1 text-[10px]">
                  Create a new franchise below.
                </p>
              </div>
            )}
          </div>

          <div className="border-t ad-border pt-5">
            <h3 className="ad-text mb-3 text-xs font-bold">Create a new franchise</h3>

            <input
              type="text"
              value={newFranchiseName}
              onChange={(event) => setNewFranchiseName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !saving) onCreateFranchise()
              }}
              placeholder="Enter franchise name..."
              maxLength={100}
              className="ad-soft ad-text w-full rounded-lg border ad-border px-3 py-3 text-xs outline-none transition placeholder:text-(--ad-subtle) focus:border-red-500/50"
            />

            <button
              type="button"
              onClick={onCreateFranchise}
              disabled={saving || !newFranchiseName.trim()}
              className="ad-primary-button mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Plus size={15} />
              )}
              Create Franchise & Add Anime
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- MAIN PAGE ---------------- */

function AnimeDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const animeId = Number(id)
  const validId = Number.isInteger(animeId) && animeId > 0

  const [anime, setAnime] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [saving, setSaving] = useState(false)
  const [savingAction, setSavingAction] = useState('')

  const [currentEntryData, setCurrentEntryData] = useState(null)
  const [relatedSavedData, setRelatedSavedData] = useState(null)

  const [relatedSavingId, setRelatedSavingId] = useState(null)
  const [franchiseData, setFranchiseData] = useState(null)

  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('success')

  const [franchiseModalOpen, setFranchiseModalOpen] = useState(false)
  const [franchiseOptions, setFranchiseOptions] = useState([])
  const [franchisesLoading, setFranchisesLoading] = useState(true)
  const [newFranchiseName, setNewFranchiseName] = useState('')

  const currentAnimeReady = anime?.id === animeId

  const currentEntryReady =
    !user?.id ||
    (
      currentEntryData?.animeId === animeId &&
      currentEntryData?.userId === user.id
    )

  const currentEntry = currentEntryReady && user?.id
    ? currentEntryData?.data || null
    : null

  // Fetch main anime details.
  useEffect(() => {
    if (!validId) return

    const controller = new AbortController()

    async function fetchAnimeDetails() {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(ANILIST_API, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            query: DETAILS_QUERY,
            variables: { id: animeId },
          }),
          signal: controller.signal,
        })

        const result = await response.json()

        if (!response.ok || result.errors) {
          throw new Error(
            result.errors?.[0]?.message || 'Unable to load anime details.',
          )
        }

        if (!result.data?.Media) {
          throw new Error('Anime not found.')
        }

        if (!controller.signal.aborted) {
          setAnime(result.data.Media)
          setError('')
          setLoading(false)
        }
      } catch (err) {
        if (err.name !== 'AbortError' && !controller.signal.aborted) {
          console.error('Anime Details Error:', err)
          setError(err.message || 'Something went wrong.')
          setLoading(false)
        }
      }
    }

    fetchAnimeDetails()

    return () => controller.abort()
  }, [animeId, validId])

  // Load all connected franchise entries.
  useEffect(() => {
    if (!currentAnimeReady || !anime?.id) return

    let active = true

    async function loadFranchise() {
      try {
        const entries = await fetchFranchiseEntries(anime)

        if (active) {
          setFranchiseData({
            animeId: anime.id,
            entries,
          })
        }
      } catch (err) {
        console.error('Franchise Loading Error:', err)

        const directEntries = [
          { ...anime, relationType: 'MAIN' },
          ...(anime.relations?.edges || [])
            .filter((edge) => edge.node?.type === 'ANIME')
            .map((edge) => ({
              ...edge.node,
              relationType: edge.relationType,
            })),
        ]

        if (active) {
          const unique = new Map()
          directEntries.forEach((entry) => unique.set(entry.id, entry))

          setFranchiseData({
            animeId: anime.id,
            entries: Array.from(unique.values()),
          })
        }
      }
    }

    loadFranchise()

    return () => {
      active = false
    }
  }, [anime, currentAnimeReady])

  const franchiseEntries = useMemo(() => {
    if (anime?.id && franchiseData?.animeId === anime.id) {
      return franchiseData.entries || []
    }

    if (!anime || !currentAnimeReady) return []

    return [
      { ...anime, relationType: 'MAIN' },
      ...(anime.relations?.edges || [])
        .filter((edge) => edge.node?.type === 'ANIME')
        .map((edge) => ({
          ...edge.node,
          relationType: edge.relationType,
        })),
    ]
  }, [franchiseData, anime, currentAnimeReady])

  const franchiseLoading = Boolean(
    currentAnimeReady &&
    anime?.id &&
    franchiseData?.animeId !== anime.id,
  )

  // Check whether the main anime is saved.
  useEffect(() => {
    let active = true

    async function checkSavedAnime() {
      if (!currentAnimeReady || !anime?.id || !user?.id) return

      const { data, error: lookupError } = await supabase
        .from('anime')
        .select('id, is_watchlist, status, franchise_id, franchise_name')
        .eq('user_id', user.id)
        .eq('anilist_id', anime.id)
        .maybeSingle()

      if (!active) return

      if (lookupError) {
        console.error('Anime Check Error:', lookupError)
        setCurrentEntryData({
          animeId: anime.id,
          userId: user.id,
          data: null,
        })
        return
      }

      setCurrentEntryData({
        animeId: anime.id,
        userId: user.id,
        data: data || null,
      })
    }

    checkSavedAnime()

    return () => {
      active = false
    }
  }, [anime?.id, user?.id, currentAnimeReady])

  async function refreshCurrentEntry() {
    if (!anime?.id || !user?.id) return

    const { data, error: lookupError } = await supabase
      .from('anime')
      .select('id, is_watchlist, status, franchise_id, franchise_name')
      .eq('user_id', user.id)
      .eq('anilist_id', anime.id)
      .maybeSingle()

    if (lookupError) throw lookupError

    setCurrentEntryData({
      animeId: anime.id,
      userId: user.id,
      data: data || null,
    })
  }

  const relatedAnime = useMemo(
    () =>
      franchiseEntries
        .filter((entry) => entry.id !== anime?.id)
        .filter((entry) => entry.id && entry.type === 'ANIME')
        .sort((a, b) => {
          const yearA = a.startDate?.year || a.seasonYear || Infinity
          const yearB = b.startDate?.year || b.seasonYear || Infinity

          if (yearA !== yearB) return yearA - yearB
          return a.id - b.id
        }),
    [franchiseEntries, anime?.id],
  )

  const relatedAnimeIds = useMemo(
    () => relatedAnime.map((entry) => entry.id),
    [relatedAnime],
  )

  const franchiseInfo = useMemo(
    () => getFranchiseInfo(anime, franchiseEntries),
    [anime, franchiseEntries],
  )

  const relatedSavedReady =
    !user?.id ||
    relatedAnimeIds.length === 0 ||
    (
      relatedSavedData?.animeId === animeId &&
      relatedSavedData?.userId === user.id
    )

  const relatedSaved = relatedSavedReady && user?.id
    ? relatedSavedData?.data || {}
    : {}

  const relatedSavedLoading = Boolean(
    user?.id &&
    relatedAnimeIds.length > 0 &&
    !relatedSavedReady,
  )

  // Check which related anime are already saved.
  useEffect(() => {
    let active = true

    async function checkRelatedAnime() {
      if (
        !currentAnimeReady ||
        !user?.id ||
        relatedAnimeIds.length === 0
      ) {
        return
      }

      const { data, error: lookupError } = await supabase
        .from('anime')
        .select('anilist_id, is_watchlist')
        .eq('user_id', user.id)
        .in('anilist_id', relatedAnimeIds)

      if (!active) return

      if (lookupError) {
        console.error('Related Anime Check Error:', lookupError)
        setRelatedSavedData({
          animeId,
          userId: user.id,
          data: {},
        })
        return
      }

      const saved = {}

      data?.forEach((entry) => {
        saved[entry.anilist_id] = entry.is_watchlist
          ? 'watchlist'
          : 'collection'
      })

      setRelatedSavedData({
        animeId,
        userId: user.id,
        data: saved,
      })
    }

    checkRelatedAnime()

    return () => {
      active = false
    }
  }, [user?.id, animeId, currentAnimeReady, relatedAnimeIds])

  // Load existing Watchlist franchises.
  useEffect(() => {
    let active = true

    async function loadWatchlistFranchises() {
      if (!user?.id) {
        setFranchisesLoading(false)
        return
      }

      const { data, error: lookupError } = await supabase
        .from('anime')
        .select('franchise_id, franchise_name, title')
        .eq('user_id', user.id)
        .eq('is_watchlist', true)

      if (!active) return

      if (lookupError) {
        console.error('Watchlist Franchise Error:', lookupError)
        setFranchiseOptions([])
        setFranchisesLoading(false)
        return
      }

      const grouped = new Map()

      ;(data || []).forEach((entry) => {
        const name = entry.franchise_name?.trim()
        if (!name) return

        const key = entry.franchise_id || name.toLowerCase()

        if (!grouped.has(key)) {
          grouped.set(key, {
            key,
            id: entry.franchise_id || `manual-${key}`,
            name,
            count: 0,
          })
        }

        grouped.get(key).count += 1
      })

      setFranchiseOptions(
        Array.from(grouped.values()).sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      )
      setFranchisesLoading(false)
    }

    loadWatchlistFranchises()

    return () => {
      active = false
    }
  }, [user?.id])

  function openFranchiseModal() {
    if (!user) {
      setMessage('Please log in to add anime to a franchise.')
      setMessageType('error')
      return
    }

    setMessage('')
    setNewFranchiseName('')
    setFranchiseModalOpen(true)
  }

  // Save the selected anime to a chosen Watchlist franchise only.
  async function addAnimeToFranchise(franchise) {
    if (!user?.id || !anime || saving) return

    setSaving(true)
    setSavingAction('franchise')
    setMessage('')

    try {
      const franchiseId = franchise.id || `manual-${anime.id}`
      const franchiseName = franchise.name.trim()

      const { data: existing, error: lookupError } = await supabase
        .from('anime')
        .select('id')
        .eq('user_id', user.id)
        .eq('anilist_id', anime.id)
        .maybeSingle()

      if (lookupError) throw lookupError

      const animeData = {
        title: getTitle(anime),
        image_url:
          anime.coverImage?.large ||
          anime.coverImage?.extraLarge ||
          null,
        anime_type: anime.format || 'Unknown',
        total_episodes: anime.episodes || 0,
        status: 'Planning',
        is_watchlist: true,
        franchise_id: franchiseId,
        franchise_name: franchiseName,
        relation_type: franchiseInfo.relation_type || 'RELATED',
      }

      if (existing) {
        const { error: updateError } = await supabase
          .from('anime')
          .update(animeData)
          .eq('id', existing.id)
          .eq('user_id', user.id)

        if (updateError) throw updateError
      } else {
        const { error: insertError } = await supabase
          .from('anime')
          .insert({
            user_id: user.id,
            anilist_id: anime.id,
            episodes_watched: 0,
            rating: null,
            is_favourite: false,
            ...animeData,
          })

        if (insertError) throw insertError
      }

      await refreshCurrentEntry()

      setFranchiseModalOpen(false)
      setMessage(
        `${getTitle(anime)} was added to "${franchiseName}". Only this anime was added.`,
      )
      setMessageType('success')
    } catch (err) {
      console.error('Add Anime to Franchise Error:', err)
      setMessage(err.message || 'Unable to add this anime to the franchise.')
      setMessageType('error')
    } finally {
      setSaving(false)
      setSavingAction('')
    }
  }

  function createNewFranchise() {
    const name = newFranchiseName.trim()

    if (!name || !anime || saving) return

    const existingFranchise = franchiseOptions.find(
      (franchise) => franchise.name.toLowerCase() === name.toLowerCase(),
    )

    if (existingFranchise) {
      addAnimeToFranchise(existingFranchise)
      return
    }

    addAnimeToFranchise({
      id: `manual-${anime.id}`,
      name,
    })
  }

  // Add only the currently selected anime to Completed.
  async function addToCompleted() {
    if (!user) {
      setMessage('Please log in to save anime.')
      setMessageType('error')
      return
    }

    if (!anime || saving) return

    setSaving(true)
    setSavingAction('completed')
    setMessage('')

    try {
      const { data: existing, error: lookupError } = await supabase
        .from('anime')
        .select('id')
        .eq('user_id', user.id)
        .eq('anilist_id', anime.id)
        .maybeSingle()

      if (lookupError) throw lookupError

      const animeData = {
        title: getTitle(anime),
        image_url:
          anime.coverImage?.large ||
          anime.coverImage?.extraLarge ||
          null,
        anime_type: anime.format || 'Unknown',
        total_episodes: anime.episodes || 0,
        status: 'Completed',
        is_watchlist: false,
        ...franchiseInfo,
      }

      if (existing) {
        const { error: updateError } = await supabase
          .from('anime')
          .update(animeData)
          .eq('id', existing.id)
          .eq('user_id', user.id)

        if (updateError) throw updateError
      } else {
        const { error: insertError } = await supabase
          .from('anime')
          .insert({
            user_id: user.id,
            anilist_id: anime.id,
            episodes_watched: anime.episodes || 0,
            rating: null,
            is_favourite: false,
            ...animeData,
          })

        if (insertError) throw insertError
      }

      await refreshCurrentEntry()

      setMessage(
        `${getTitle(anime)} was added to Completed. No other franchise anime were changed.`,
      )
      setMessageType('success')
    } catch (err) {
      console.error('Add Completed Error:', err)
      setMessage(err.message || 'Unable to add this anime to Completed.')
      setMessageType('error')
    } finally {
      setSaving(false)
      setSavingAction('')
    }
  }

  // Add exactly one related anime to the same list as the main anime.
  async function addRelatedToFranchise(related, relationType) {
    if (!user) {
      setMessage('Please log in to add anime.')
      setMessageType('error')
      return
    }

    if (!currentEntry) {
      setMessage(
        'Add the main anime to your Collection or Watchlist first.',
      )
      setMessageType('error')
      return
    }

    if (relatedSavingId !== null || saving) return

    if (relatedSaved[related.id]) {
      setMessage(`${getTitle(related)} is already saved.`)
      setMessageType('success')
      return
    }

    setRelatedSavingId(related.id)
    setMessage('')

    try {
      const isWatchlist = currentEntry.is_watchlist

      const animeData = {
        title: getTitle(related),
        image_url: related.coverImage?.large || null,
        anime_type: related.format || 'Unknown',
        total_episodes: related.episodes || 0,
        status: 'Planning',
        is_watchlist: isWatchlist,
        franchise_id: currentEntry.franchise_id || franchiseInfo.franchise_id,
        franchise_name: currentEntry.franchise_name || franchiseInfo.franchise_name,
        relation_type: relationType || related.relationType || 'RELATED',
      }

      const { data: existing, error: lookupError } = await supabase
        .from('anime')
        .select('id')
        .eq('user_id', user.id)
        .eq('anilist_id', related.id)
        .maybeSingle()

      if (lookupError) throw lookupError

      if (existing) {
        const { error: updateError } = await supabase
          .from('anime')
          .update(animeData)
          .eq('id', existing.id)
          .eq('user_id', user.id)

        if (updateError) throw updateError
      } else {
        const { error: insertError } = await supabase
          .from('anime')
          .insert({
            user_id: user.id,
            anilist_id: related.id,
            episodes_watched: 0,
            rating: null,
            is_favourite: false,
            ...animeData,
          })

        if (insertError) throw insertError
      }

      setRelatedSavedData((previous) => {
        const previousData =
          previous?.animeId === animeId && previous?.userId === user.id
            ? previous.data || {}
            : {}

        return {
          animeId,
          userId: user.id,
          data: {
            ...previousData,
            [related.id]: isWatchlist ? 'watchlist' : 'collection',
          },
        }
      })

      setMessage(
        `${getTitle(related)} added to ${
          isWatchlist ? 'Watchlist' : 'My Collection'
        } under ${currentEntry.franchise_name || franchiseInfo.franchise_name}.`,
      )
      setMessageType('success')
    } catch (err) {
      console.error('Add Related Anime Error:', err)
      setMessage(err.message || 'Unable to add this anime.')
      setMessageType('error')
    } finally {
      setRelatedSavingId(null)
    }
  }

  if (!validId) {
    return (
      <div className="anime-details-page">
        <AnimeDetailsStyles />
        <ErrorScreen
          message="Invalid anime ID."
          onBack={() => navigate(-1)}
        />
      </div>
    )
  }

  if (error && (!anime || anime.id !== animeId)) {
    return (
      <div className="anime-details-page">
        <AnimeDetailsStyles />
        <ErrorScreen
          message={error}
          onBack={() => navigate(-1)}
        />
      </div>
    )
  }

  const initialLoading =
    loading ||
    !currentAnimeReady ||
    !currentEntryReady ||
    franchiseLoading ||
    relatedSavedLoading

  if (initialLoading) {
    return <AnimeDetailsSkeleton />
  }

  const title = getTitle(anime)
  const studioNames = anime.studios?.nodes?.map((studio) => studio.name) || []
  const description = cleanDescription(anime.description)

  return (
    <div className="anime-details-page min-w-0 space-y-5 pb-10 sm:space-y-7">
      <AnimeDetailsStyles />

      <button
        type="button"
        onClick={() => navigate(-1)}
        className="ad-surface ad-muted inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition hover:text-red-500"
      >
        <ArrowLeft size={15} />
        Back
      </button>

      {/* Hero */}
      <section className="ad-hero rounded-2xl border ad-border shadow-xl">
        {anime.bannerImage && (
          <div
            className="absolute inset-0 -z-20 bg-cover bg-center"
            style={{ backgroundImage: `url(${anime.bannerImage})` }}
          />
        )}

        <div className="ad-hero-overlay" />

        <div className="grid gap-5 p-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6 sm:p-7 md:p-9">
          <div className="mx-auto w-36 sm:mx-0 sm:w-full">
            {anime.coverImage?.extraLarge || anime.coverImage?.large ? (
              <img
                src={anime.coverImage?.extraLarge || anime.coverImage?.large}
                alt={title}
                className="aspect-3/4 w-full rounded-xl border ad-border object-cover shadow-xl"
              />
            ) : (
              <div className="ad-raised ad-muted flex aspect-3/4 items-center justify-center rounded-xl border ad-border">
                <Tv size={40} />
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="ad-tag rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
                {anime.format || 'Anime'}
              </span>

              {anime.seasonYear && (
                <span className="ad-muted text-xs">{anime.seasonYear}</span>
              )}

              {anime.season && (
                <span className="ad-subtle text-xs">{anime.season}</span>
              )}
            </div>

            <h1 className="ad-text mt-3 wrap-break-words text-2xl font-black leading-tight sm:text-3xl md:text-4xl">
              {title}
            </h1>

            {anime.title?.romaji && anime.title.romaji !== title && (
              <p className="ad-muted mt-2 wrap-break-words text-sm">
                {anime.title.romaji}
              </p>
            )}

            {anime.title?.native && (
              <p className="ad-subtle mt-1 wrap-break-words text-sm">
                {anime.title.native}
              </p>
            )}

            <div className="ad-muted mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
              <span className="flex items-center gap-1.5 text-yellow-500">
                <Star size={14} fill="currentColor" />
                {anime.averageScore
                  ? `${(anime.averageScore / 10).toFixed(1)}/10`
                  : 'Not rated'}
              </span>

              <span className="flex items-center gap-1.5">
                <Tv size={14} />
                {anime.episodes ?? '?'} Episodes
              </span>

              <span className="ad-soft ad-border rounded-md border px-2 py-1">
                {anime.status?.replaceAll('_', ' ') || 'Unknown'}
              </span>
            </div>

            {currentEntry && (
              <div className="mt-4">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-green-500/20 bg-green-500/10 px-3 py-2 text-[11px] font-semibold text-green-600">
                  <Check size={13} />
                  {currentEntry.is_watchlist
                    ? `In Watchlist${currentEntry.franchise_name ? ` · ${currentEntry.franchise_name}` : ''}`
                    : `In My Collection · ${currentEntry.status}`}
                </span>
              </div>
            )}

            {/* Two main actions */}
            <div className="mt-5 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
              <button
                type="button"
                onClick={openFranchiseModal}
                disabled={saving}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-blue-500/25 bg-blue-500/10 px-5 py-2.5 text-xs font-bold text-blue-500 transition hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving && savingAction === 'franchise' ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <FolderOpen size={15} />
                )}
                Add to Franchise
              </button>

              <button
                type="button"
                onClick={addToCompleted}
                disabled={saving || currentEntry?.status === 'Completed' && !currentEntry.is_watchlist}
                className="ad-primary-button inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-xs font-bold shadow-lg transition disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving && savingAction === 'completed' ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : currentEntry?.status === 'Completed' && !currentEntry.is_watchlist ? (
                  <Check size={15} />
                ) : (
                  <Trophy size={15} />
                )}
                {currentEntry?.status === 'Completed' && !currentEntry.is_watchlist
                  ? 'Already Completed'
                  : 'Add to Completed'}
              </button>
            </div>

            {message && (
              <div
                className={`mt-4 rounded-lg border px-3 py-2.5 text-xs leading-5 ${
                  messageType === 'error'
                    ? 'border-red-500/20 bg-red-500/10 text-red-500'
                    : 'border-green-500/20 bg-green-500/10 text-green-600'
                }`}
              >
                {message}
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate('/collection')}
              className="ad-muted mt-4 inline-flex min-h-10 items-center gap-2 self-start text-xs font-semibold transition hover:text-red-500"
            >
              <PlayCircle size={15} />
              View My Collection
            </button>
          </div>
        </div>
      </section>

      {/* Related anime */}
      <section className="ad-surface overflow-hidden rounded-2xl border">
        <div className="flex flex-col gap-3 border-b ad-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="ad-tag flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
              <Film size={18} />
            </div>

            <div className="min-w-0">
              <h2 className="ad-text text-sm font-bold">
                Related Anime & Franchise
              </h2>
              <p className="ad-subtle mt-0.5 text-[10px] leading-5">
                Browse seasons, sequels, prequels, movies, OVAs and specials
              </p>
            </div>
          </div>

          <span className="ad-soft ad-border ad-muted self-start rounded-md border px-2 py-1 text-[10px] sm:self-auto">
            {relatedAnime.length} Entries
          </span>
        </div>

        {relatedAnime.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 sm:p-4 md:grid-cols-4 lg:grid-cols-5">
            {relatedAnime.map((related) => {
              const savedList = relatedSaved[related.id]
              const isSaving = relatedSavingId === related.id

              return (
                <div
                  key={related.id}
                  className="ad-card group min-w-0 overflow-hidden rounded-xl transition"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/anime/${related.id}`)}
                    className="ad-raised relative block w-full overflow-hidden text-left"
                  >
                    {related.coverImage?.large ? (
                      <img
                        src={related.coverImage.large}
                        alt={getTitle(related)}
                        loading="lazy"
                        className="aspect-3/4 w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="ad-muted flex aspect-3/4 items-center justify-center">
                        <Film size={28} />
                      </div>
                    )}

                    <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent p-2 pt-7">
                      <span className="inline-block rounded-md border border-red-400/20 bg-black/60 px-2 py-1 text-[9px] font-semibold text-red-300">
                        {formatRelation(related.relationType)}
                      </span>
                    </div>

                    <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                      <ExternalLink size={13} />
                    </div>
                  </button>

                  <div className="p-2.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/anime/${related.id}`)}
                      className="w-full text-left"
                    >
                      <h3 className="ad-text line-clamp-2 text-xs font-semibold leading-5 transition group-hover:text-red-500">
                        {getTitle(related)}
                      </h3>

                      <p className="ad-subtle mt-1 text-[10px]">
                        {related.seasonYear || related.startDate?.year || 'Anime'}
                        {related.format ? ` • ${related.format}` : ''}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => addRelatedToFranchise(related, related.relationType)}
                      disabled={
                        !currentEntry ||
                        saving ||
                        relatedSavingId !== null ||
                        Boolean(savedList)
                      }
                      className={`mt-3 flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[10px] font-bold transition disabled:cursor-not-allowed ${
                        savedList
                          ? 'border border-green-500/20 bg-green-500/10 text-green-600'
                          : !currentEntry
                            ? 'ad-soft ad-muted ad-border border'
                            : 'border border-red-500/25 bg-red-500/10 text-red-500 hover:bg-red-500/20'
                      }`}
                    >
                      {isSaving ? (
                        <>
                          <Loader2 size={12} className="animate-spin" />
                          Adding...
                        </>
                      ) : savedList ? (
                        <>
                          <Check size={12} />
                          Added
                        </>
                      ) : (
                        <>
                          <Bookmark size={12} />
                          Add to This Franchise
                        </>
                      )}
                    </button>

                    {savedList && (
                      <p className="ad-subtle mt-1.5 text-center text-[9px]">
                        In {savedList === 'watchlist' ? 'Watchlist' : 'Collection'}
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            <Film size={27} className="ad-subtle" />
            <p className="ad-text mt-3 text-xs font-semibold">
              No related anime found
            </p>
            <p className="ad-subtle mt-1 max-w-sm text-[10px] leading-5">
              AniList has not provided any related entries for this anime.
            </p>
          </div>
        )}
      </section>

      {/* Genres */}
      <section className="ad-surface rounded-2xl border p-4 sm:p-5">
        <SectionHeading title="Genres" />

        {anime.genres?.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {anime.genres.map((genre) => (
              <span key={genre} className="ad-tag rounded-full px-3 py-1.5 text-[11px] font-medium">
                {genre}
              </span>
            ))}
          </div>
        ) : (
          <p className="ad-subtle text-xs">No genres available.</p>
        )}
      </section>

      {/* Synopsis */}
      <section className="ad-surface rounded-2xl border p-4 sm:p-5">
        <SectionHeading title="Synopsis" />

        {description ? (
          <p className="ad-muted whitespace-pre-line text-xs leading-7 sm:text-sm">
            {description}
          </p>
        ) : (
          <p className="ad-subtle text-xs">
            No synopsis available for this anime.
          </p>
        )}
      </section>

      {/* Anime information */}
      <section className="ad-surface rounded-2xl border p-4 sm:p-5">
        <SectionHeading title="Anime Information" />

        <div className="grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          <InfoItem label="Format" value={anime.format} />
          <InfoItem label="Episodes" value={anime.episodes} />

          <InfoItem
            label="Score"
            value={anime.averageScore ? `${(anime.averageScore / 10).toFixed(1)}/10` : null}
          />

          <InfoItem label="Season" value={anime.season} />
          <InfoItem label="Year" value={anime.seasonYear} />

          <InfoItem
            label="Status"
            value={anime.status?.replaceAll('_', ' ')}
          />

          <InfoItem
            label="Duration"
            value={anime.duration ? `${anime.duration} minutes` : null}
          />

          <InfoItem label="Country" value={anime.countryOfOrigin} />

          <InfoItem
            label="Source"
            value={anime.source?.replaceAll('_', ' ')}
          />

          <InfoItem label="Start Date" value={formatDate(anime.startDate)} />
          <InfoItem label="End Date" value={formatDate(anime.endDate)} />
          <InfoItem label="Main Studio" value={studioNames.join(', ')} />
        </div>
      </section>

      <AddToFranchiseModal
        open={franchiseModalOpen}
        onClose={() => setFranchiseModalOpen(false)}
        franchises={franchiseOptions}
        franchisesLoading={franchisesLoading}
        newFranchiseName={newFranchiseName}
        setNewFranchiseName={setNewFranchiseName}
        onSelectFranchise={addAnimeToFranchise}
        onCreateFranchise={createNewFranchise}
        saving={saving}
      />
    </div>
  )
}

function SectionHeading({ title }) {
  return (
    <h2 className="ad-text mb-4 flex items-center gap-2 text-sm font-bold">
      <span className="h-4 w-1 rounded-full bg-[#e50914]" />
      {title}
    </h2>
  )
}

function InfoItem({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="ad-subtle text-[10px] font-medium uppercase tracking-wider">
        {label}
      </p>
      <p className="ad-text mt-1.5 wrap-break-words text-xs font-medium">
        {value || 'Unknown'}
      </p>
    </div>
  )
}

function ErrorScreen({ message, onBack }) {
  return (
    <div className="anime-details-page flex min-h-107.5 flex-col items-center justify-center px-4 text-center">
      <AnimeDetailsStyles />
      <AlertCircle size={34} className="text-red-500" />
      <p className="ad-text mt-3 text-sm font-semibold">{message}</p>

      <button
        type="button"
        onClick={onBack}
        className="ad-primary-button mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition"
      >
        <ArrowLeft size={15} />
        Go Back
      </button>
    </div>
  )
}

export default AnimeDetails
