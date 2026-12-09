
import { useEffect, useState } from 'react'

import {
  BarChart3,
  Tv,
  CheckCircle,
  Play,
  Clock,
  Pause,
  XCircle,
  Star,
  Film,
  Tags,
  Timer,
  Target,
  Award,
  Trophy,
  Activity,
  Medal,
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts'

import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

const COLORS = [
  '#e50914',
  '#a855f7',
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#f97316',
]

const STATUS_CONFIG = [
  {
    name: 'Watching',
    color: '#3b82f6',
    text: 'text-blue-400',
    bg: 'bg-blue-500/10',
    icon: Play,
  },
  {
    name: 'Completed',
    color: '#10b981',
    text: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    icon: CheckCircle,
  },
  {
    name: 'Planning',
    color: '#a855f7',
    text: 'text-purple-400',
    bg: 'bg-purple-500/10',
    icon: Clock,
  },
  {
    name: 'On Hold',
    color: '#f59e0b',
    text: 'text-amber-400',
    bg: 'bg-amber-500/10',
    icon: Pause,
  },
  {
    name: 'Dropped',
    color: '#ef4444',
    text: 'text-red-400',
    bg: 'bg-red-500/10',
    icon: XCircle,
  },
]

const tooltipStyle = {
  backgroundColor: '#171b29',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '12px',
  color: '#fff',
  fontSize: '12px',
}

// --------------------------------------------------
// AniList request cache and rate-limit protection
// --------------------------------------------------

const genreCache = new Map()
const genreRequests = new Map()

let anilistCooldownUntil = 0
let lastAnilistRequestStart = 0

const ANILIST_REQUEST_INTERVAL = 1200

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForAniList() {
  const now = Date.now()

  const scheduledTime = Math.max(
    now,
    lastAnilistRequestStart + ANILIST_REQUEST_INTERVAL,
    anilistCooldownUntil
  )

  lastAnilistRequestStart = scheduledTime

  const waitTime = scheduledTime - now

  if (waitTime > 0) {
    await sleep(waitTime)
  }
}

function getRetryDelay(response, attempt) {
  const retryAfter = response.headers.get('Retry-After')

  if (retryAfter) {
    const seconds = Number(retryAfter)

    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(seconds * 1000, 60000)
    }

    const retryDate = new Date(retryAfter).getTime()

    if (Number.isFinite(retryDate)) {
      return Math.min(
        Math.max(retryDate - Date.now(), 1000),
        60000
      )
    }
  }

  return Math.min(3000 * (attempt + 1), 60000)
}

async function fetchAniListGenres(animeIds) {
  const ids = [...animeIds].sort((a, b) => a - b)
  const cacheKey = ids.join(',')

  if (genreCache.has(cacheKey)) {
    return genreCache.get(cacheKey)
  }

  if (genreRequests.has(cacheKey)) {
    return genreRequests.get(cacheKey)
  }

  const requestPromise = (async () => {
    const query = `
      query ($ids: [Int]) {
        Page(perPage: 50) {
          media(id_in: $ids, type: ANIME) {
            id
            genres
          }
        }
      }
    `

    let lastError = null

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await waitForAniList()

        const response = await fetch('https://graphql.anilist.co', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            query,
            variables: { ids },
          }),
        })

        if (response.status === 429) {
          const retryDelay = getRetryDelay(response, attempt)

          anilistCooldownUntil = Math.max(
            anilistCooldownUntil,
            Date.now() + retryDelay
          )

          lastError = new Error(
            'AniList is receiving too many requests. Please try again later.'
          )

          if (attempt < 2) continue

          throw lastError
        }

        if (!response.ok) {
          throw new Error(
            `Unable to load genre information (HTTP ${response.status}).`
          )
        }

        const result = await response.json()

        if (result.errors) {
          throw new Error(
            'AniList could not load genre information.'
          )
        }

        const media = result.data?.Page?.media || []

        genreCache.set(cacheKey, media)

        return media
      } catch (fetchError) {
        lastError = fetchError

        if (attempt < 2) {
          await sleep(1500 * (attempt + 1))
        }
      }
    }

    throw lastError || new Error(
      'Unable to load genres right now.'
    )
  })()

  genreRequests.set(cacheKey, requestPromise)

  try {
    return await requestPromise
  } finally {
    genreRequests.delete(cacheKey)
  }
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString()
}

// --------------------------------------------------
// Theme styles
// --------------------------------------------------

function StatisticsStyles() {
  return (
    <style>{`
      .statistics-page {
        --st-page: #08090d;
        --st-panel: #0d0f17;
        --st-raised: rgba(255,255,255,0.035);
        --st-border: rgba(255,255,255,0.075);
        --st-text: #f9fafb;
        --st-muted: #9ca3af;
        --st-subtle: #6b7280;
        --st-track: rgba(255,255,255,0.07);
        --st-skeleton: #20232e;
        --st-highlight: #343846;
      }

      html[data-theme="light"] .statistics-page {
        --st-page: #f5f6fa;
        --st-panel: #ffffff;
        --st-raised: rgba(15,23,42,0.035);
        --st-border: rgba(15,23,42,0.11);
        --st-text: #171923;
        --st-muted: #4b5563;
        --st-subtle: #6b7280;
        --st-track: rgba(15,23,42,0.09);
        --st-skeleton: #e5e7eb;
        --st-highlight: #f8fafc;
      }

      html[data-theme="red"] .statistics-page {
        --st-page: #100709;
        --st-panel: #1a0c11;
        --st-raised: rgba(229,9,20,0.055);
        --st-border: rgba(229,9,20,0.17);
        --st-text: #fff5f5;
        --st-muted: #d1aeb2;
        --st-subtle: #a47e84;
        --st-track: rgba(255,255,255,0.08);
        --st-skeleton: #351820;
        --st-highlight: #51232d;
      }

      .statistics-page .stats-panel {
        background: var(--st-panel);
        border-color: var(--st-border);
      }

      .statistics-page .stats-text {
        color: var(--st-text);
      }

      .statistics-page .stats-muted {
        color: var(--st-muted);
      }

      .statistics-page .stats-subtle {
        color: var(--st-subtle);
      }

      .statistics-page .stats-raised {
        background: var(--st-raised);
        border-color: var(--st-border);
      }

      .statistics-page .stats-track {
        background: var(--st-track);
      }

      html[data-theme="light"] .statistics-page .text-white {
        color: var(--st-text) !important;
      }

      html[data-theme="light"] .statistics-page .text-gray-200,
      html[data-theme="light"] .statistics-page .text-gray-300 {
        color: #374151 !important;
      }

      html[data-theme="light"] .statistics-page .text-gray-400 {
        color: #4b5563 !important;
      }

      html[data-theme="light"] .statistics-page .text-gray-500 {
        color: #6b7280 !important;
      }

      html[data-theme="light"] .statistics-page .text-gray-600 {
        color: #9ca3af !important;
      }

      html[data-theme="light"] .statistics-page [class*="border-white"] {
        border-color: rgba(15,23,42,0.11) !important;
      }

      html[data-theme="light"] .statistics-page [class*="bg-white/"] {
        background-color: rgba(15,23,42,0.035);
      }

      html[data-theme="light"] .statistics-page [class*="bg-\\\\[#0d0f17\\\\]"] {
        background-color: #ffffff !important;
      }

      html[data-theme="light"] .statistics-page .bg-\\\\[\\\\#0d0f17\\\\] {
        background-color: #ffffff !important;
      }

      html[data-theme="light"] .statistics-page .text-red-400 {
        color: #dc2626;
      }

      .statistics-skeleton {
        background: var(--st-skeleton);
        overflow: hidden;
        position: relative;
        border-radius: 9px;
      }

      .statistics-skeleton::after {
        content: "";
        position: absolute;
        inset: 0;
        transform: translateX(-100%);
        background: linear-gradient(
          90deg,
          transparent,
          var(--st-highlight),
          transparent
        );
        animation: statisticsShimmer 1.45s infinite;
      }

      @keyframes statisticsShimmer {
        100% {
          transform: translateX(100%);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .statistics-skeleton::after {
          animation: none;
        }
      }
    `}</style>
  )
}

// --------------------------------------------------
// Skeleton components
// --------------------------------------------------

function SkeletonBlock({ className = '' }) {
  return (
    <div className={`statistics-skeleton ${className}`} />
  )
}

function StatCardSkeleton() {
  return (
    <div className="stats-panel relative overflow-hidden rounded-2xl border p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-3">
          <SkeletonBlock className="h-3 w-24" />
          <SkeletonBlock className="h-9 w-20" />
          <SkeletonBlock className="h-3 w-32" />
        </div>
        <SkeletonBlock className="h-11 w-11 rounded-xl" />
      </div>
      <SkeletonBlock className="mt-5 h-1 w-full" />
    </div>
  )
}

function PanelSkeleton({ children, className = '' }) {
  return (
    <div className={`stats-panel rounded-2xl border p-4 sm:p-5 ${className}`}>
      {children}
    </div>
  )
}

function SectionHeadingSkeleton() {
  return (
    <div className="mb-5 flex items-center gap-3">
      <SkeletonBlock className="h-10 w-10 shrink-0 rounded-xl" />
      <div className="flex-1 space-y-2">
        <SkeletonBlock className="h-4 w-40 max-w-full" />
        <SkeletonBlock className="h-3 w-56 max-w-full" />
      </div>
    </div>
  )
}

function StatisticsSkeleton() {
  return (
    <div className="statistics-page min-w-0 space-y-6 pb-28 sm:pb-10">
      <StatisticsStyles />

      {/* Header skeleton */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="w-full space-y-3">
          <SkeletonBlock className="h-3 w-36" />
          <SkeletonBlock className="h-8 w-72 max-w-full sm:h-10" />
          <SkeletonBlock className="h-3 w-full max-w-xl" />
          <SkeletonBlock className="h-3 w-4/5 max-w-md" />
        </div>

        <SkeletonBlock className="h-10 w-48 max-w-full rounded-xl" />
      </div>

      {/* Main statistics */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <SkeletonBlock className="h-5 w-5 rounded-md" />
          <SkeletonBlock className="h-4 w-36" />
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <StatCardSkeleton key={index} />
          ))}
        </div>
      </div>

      {/* Completion progress */}
      <PanelSkeleton>
        <SectionHeadingSkeleton />

        <div className="space-y-4">
          <div className="flex justify-between">
            <SkeletonBlock className="h-3 w-40" />
            <SkeletonBlock className="h-5 w-12" />
          </div>

          <SkeletonBlock className="h-3 w-full rounded-full" />
          <SkeletonBlock className="h-3 w-64 max-w-full" />

          <div className="grid grid-cols-2 gap-3 sm:w-64">
            <SkeletonBlock className="h-24 rounded-xl" />
            <SkeletonBlock className="h-24 rounded-xl" />
          </div>
        </div>
      </PanelSkeleton>

      {/* Watch time and episodes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <PanelSkeleton key={index}>
            <SectionHeadingSkeleton />
            <SkeletonBlock className="h-36 rounded-xl" />
            <SkeletonBlock className="mt-3 h-3 w-4/5" />
          </PanelSkeleton>
        ))}
      </div>

      {/* Genres */}
      <PanelSkeleton>
        <SectionHeadingSkeleton />

        <div className="space-y-5">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index}>
              <div className="mb-2 flex justify-between">
                <SkeletonBlock className="h-3 w-28" />
                <SkeletonBlock className="h-3 w-16" />
              </div>
              <SkeletonBlock className="h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      </PanelSkeleton>

      {/* Genre chart */}
      <PanelSkeleton>
        <SectionHeadingSkeleton />
        <SkeletonBlock className="h-64 w-full rounded-xl" />
      </PanelSkeleton>

      {/* Top-rated anime */}
      <PanelSkeleton>
        <SectionHeadingSkeleton />

        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="stats-raised flex items-center gap-3 rounded-xl border p-3"
            >
              <SkeletonBlock className="h-8 w-8 shrink-0 rounded-lg" />
              <SkeletonBlock className="h-14 w-10 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonBlock className="h-3 w-3/4" />
                <SkeletonBlock className="h-3 w-28" />
              </div>
              <SkeletonBlock className="h-9 w-14 shrink-0 rounded-lg" />
            </div>
          ))}
        </div>
      </PanelSkeleton>

      {/* Collection chart */}
      <PanelSkeleton>
        <SectionHeadingSkeleton />
        <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-2">
          <SkeletonBlock className="mx-auto h-56 w-56 rounded-full" />
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <SkeletonBlock key={index} className="h-12 rounded-lg" />
            ))}
          </div>
        </div>
      </PanelSkeleton>

      {/* Status cards */}
      <PanelSkeleton>
        <SectionHeadingSkeleton />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="stats-raised rounded-xl border p-4">
              <SkeletonBlock className="mb-3 h-9 w-9 rounded-lg" />
              <SkeletonBlock className="h-3 w-20" />
              <SkeletonBlock className="mt-2 h-7 w-12" />
              <SkeletonBlock className="mt-4 h-2 w-full rounded-full" />
              <SkeletonBlock className="mt-3 h-3 w-24" />
            </div>
          ))}
        </div>
      </PanelSkeleton>
    </div>
  )
}

// --------------------------------------------------
// Reusable dashboard components
// --------------------------------------------------

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent,
  iconBg,
}) {
  return (
    <div className="stats-panel group relative min-w-0 overflow-hidden rounded-2xl border p-4 transition-all duration-300 hover:border-white/20 sm:p-5">
      <div
        className="absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-[0.07] blur-2xl"
        style={{ backgroundColor: accent }}
      />

      <div className="relative flex items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <p className="stats-muted text-[11px] font-medium sm:text-xs">
            {title}
          </p>

          <h2 className="stats-text mt-3 wrap-break-words text-2xl font-bold tracking-tight sm:text-3xl">
            {value}
          </h2>

          <p className="stats-subtle mt-2 text-[10px] leading-4 sm:text-[11px]">
            {subtitle}
          </p>
        </div>

        <div className={`shrink-0 rounded-xl p-2.5 sm:p-3 ${iconBg}`}>
          <Icon size={19} style={{ color: accent }} />
        </div>
      </div>

      <div
        className="absolute bottom-0 left-0 h-0.5 w-0 transition-all duration-500 group-hover:w-full"
        style={{ backgroundColor: accent }}
      />
    </div>
  )
}

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  color = '#e50914',
}) {
  return (
    <div className="mb-5 flex min-w-0 items-center gap-3">
      <div
        className="shrink-0 rounded-xl p-2.5"
        style={{ backgroundColor: `${color}18` }}
      >
        <Icon size={19} style={{ color }} />
      </div>

      <div className="min-w-0">
        <h2 className="stats-text text-sm font-bold sm:text-base">
          {title}
        </h2>

        <p className="stats-muted mt-0.5 text-[10px] leading-4 sm:text-[11px]">
          {subtitle}
        </p>
      </div>
    </div>
  )
}

function Panel({ children, className = '' }) {
  return (
    <div className={`stats-panel min-w-0 rounded-2xl border p-4 sm:p-5 ${className}`}>
      {children}
    </div>
  )
}

// --------------------------------------------------
// Main statistics page
// --------------------------------------------------

function Statistics() {
  const { user } = useAuth()

  const [animeList, setAnimeList] = useState([])
  const [genreCounts, setGenreCounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [genreError, setGenreError] = useState('')

  // --------------------------------------------------
  // Load collection and genre information together.
  // The full-page skeleton stays visible until both
  // operations have finished.
  // --------------------------------------------------

  useEffect(() => {
    let isMounted = true

    async function fetchGenres(animeIds) {
      const genreMap = {}

      for (let i = 0; i < animeIds.length; i += 50) {
        const ids = animeIds.slice(i, i + 50)
        const media = await fetchAniListGenres(ids)

        media.forEach((anime) => {
          anime.genres?.forEach((genre) => {
            genreMap[genre] = (genreMap[genre] || 0) + 1
          })
        })
      }

      return Object.entries(genreMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
    }

    async function fetchStatistics() {
      if (!user?.id) {
        if (isMounted) {
          setAnimeList([])
          setGenreCounts([])
          setGenreError('')
          setError('')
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

        if (fetchError) throw fetchError

        const collection = data || []

        const completedAnime = collection.filter(
          (anime) => anime.status === 'Completed'
        )

        const animeIds = [
          ...new Set(
            completedAnime
              .map((anime) => Number(anime.anilist_id))
              .filter(
                (id) => Number.isInteger(id) && id > 0
              )
          ),
        ]

        let genres = []
        let genreFetchError = ''

        if (animeIds.length) {
          try {
            genres = await fetchGenres(animeIds)
          } catch (fetchError) {
            console.error(
              'Statistics genre loading error:',
              fetchError
            )

            genreFetchError = fetchError.message ||
              'Unable to load genre information.'
          }
        }

        if (!isMounted) return

        setAnimeList(collection)
        setGenreCounts(genres)
        setGenreError(genreFetchError)
        setError('')
      } catch (fetchError) {
        console.error(
          'Statistics collection loading error:',
          fetchError
        )

        if (isMounted) {
          setError(
            fetchError.message || 'Unable to load your statistics.'
          )
          setAnimeList([])
          setGenreCounts([])
          setGenreError('')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchStatistics()

    return () => {
      isMounted = false
    }
  }, [user?.id])

  // --------------------------------------------------
  // Overall collection statistics
  // --------------------------------------------------

  const totalAnime = animeList.length

  const completedAnime = animeList.filter(
    (anime) => anime.status === 'Completed'
  )

  const completed = completedAnime.length

  const watching = animeList.filter(
    (anime) => anime.status === 'Watching'
  ).length

  const planning = animeList.filter(
    (anime) => anime.status === 'Planning'
  ).length

  const onHold = animeList.filter(
    (anime) => anime.status === 'On Hold'
  ).length

  const dropped = animeList.filter(
    (anime) => anime.status === 'Dropped'
  ).length

  const completedEpisodes = completedAnime.reduce(
    (total, anime) => {
      const watched = Math.max(
        0,
        Number(anime.episodes_watched) || 0
      )

      const totalAvailable = Math.max(
        0,
        Number(anime.total_episodes) || 0
      )

      return total + (
        watched > 0 ? watched : totalAvailable
      )
    },
    0
  )

  const completedRatedAnime = completedAnime.filter(
    (anime) =>
      anime.rating !== null &&
      anime.rating !== undefined &&
      Number(anime.rating) > 0
  )

  const averageCompletedRating = completedRatedAnime.length
    ? (
        completedRatedAnime.reduce(
          (total, anime) => total + Number(anime.rating),
          0
        ) / completedRatedAnime.length
      ).toFixed(1)
    : '0.0'

  const estimatedMinutes = completedEpisodes * 24
  const watchHours = Math.floor(estimatedMinutes / 60)
  const watchDays = Math.floor(watchHours / 24)
  const remainingHours = watchHours % 24

  const watchTimeLabel =
    watchDays > 0
      ? `${watchDays}d ${remainingHours}h`
      : `${watchHours}h`

  const completionRate = totalAnime
    ? Math.round((completed / totalAnime) * 100)
    : 0

  const completedProgress = completedAnime.reduce(
    (total, anime) => {
      const watched = Math.max(
        0,
        Number(anime.episodes_watched) || 0
      )

      const available = Math.max(
        0,
        Number(anime.total_episodes) || 0
      )

      return total + (
        available > 0 ? available : watched
      )
    },
    0
  )

  const completedEpisodeProgress = completedProgress
    ? Math.min(
        100,
        (completedEpisodes / completedProgress) * 100
      )
    : 0

  const statusCounts = {
    Watching: watching,
    Completed: completed,
    Planning: planning,
    'On Hold': onHold,
    Dropped: dropped,
  }

  const pieData = STATUS_CONFIG
    .map((status) => ({
      name: status.name,
      value: statusCounts[status.name],
      color: status.color,
    }))
    .filter((item) => item.value > 0)

  const topGenres = genreCounts.slice(0, 8)

  const topRatedAnime = [...completedRatedAnime]
    .sort((a, b) => Number(b.rating) - Number(a.rating))
    .slice(0, 5)

  // --------------------------------------------------
  // Full-page loading skeleton
  // --------------------------------------------------

  if (loading) {
    return <StatisticsSkeleton />
  }

  // --------------------------------------------------
  // Error screen
  // --------------------------------------------------

  if (error) {
    return (
      <div className="statistics-page min-w-0">
        <StatisticsStyles />

        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-6">
          <div className="flex items-center gap-2">
            <Activity size={19} className="text-red-400" />

            <p className="font-semibold text-red-300">
              Unable to load statistics
            </p>
          </div>

          <p className="mt-2 text-sm text-red-200/70">
            {error}
          </p>
        </div>
      </div>
    )
  }

  // --------------------------------------------------
  // Statistics dashboard
  // --------------------------------------------------

  return (
    <div className="statistics-page min-w-0 space-y-5 pb-28 sm:space-y-6 sm:pb-10">
      <StatisticsStyles />

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2">
            <div className="h-1 w-7 rounded-full bg-red-500" />

            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-red-400">
              Your personal insights
            </span>
          </div>

          <h1 className="stats-text text-2xl font-bold tracking-tight sm:text-3xl">
            Completed Anime Statistics
          </h1>

          <p className="stats-muted mt-2 max-w-xl text-xs leading-5 sm:text-sm">
            Explore your completed anime, episodes watched, favourite genres,
            ratings, and total viewing time.
          </p>
        </div>

        <div className="flex w-fit items-center gap-2 rounded-xl border border-emerald-500/15 bg-emerald-500/5 px-3 py-2">
          <Activity size={15} className="text-emerald-400" />

          <span className="stats-muted text-xs font-medium">
            Completed anime overview
          </span>
        </div>
      </div>

      {/* Completed anime main statistics */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <CheckCircle size={17} className="text-emerald-400" />

          <h2 className="stats-text text-sm font-bold">
            Your Completed Anime
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatCard
            title="Completed Anime"
            value={formatNumber(completed)}
            subtitle="Titles finished"
            icon={CheckCircle}
            accent="#10b981"
            iconBg="bg-emerald-500/10"
          />

          <StatCard
            title="Episodes Completed"
            value={formatNumber(completedEpisodes)}
            subtitle="Episodes from completed anime"
            icon={Tv}
            accent="#3b82f6"
            iconBg="bg-blue-500/10"
          />

          <StatCard
            title="Watch Time"
            value={watchTimeLabel}
            subtitle="Estimated at 24 minutes per episode"
            icon={Timer}
            accent="#06b6d4"
            iconBg="bg-cyan-500/10"
          />

          <StatCard
            title="Average Rating"
            value={`${averageCompletedRating}/10`}
            subtitle={`From ${completedRatedAnime.length} rated completed anime`}
            icon={Star}
            accent="#f59e0b"
            iconBg="bg-amber-500/10"
          />
        </div>
      </div>

      {/* Completion overview */}
      <Panel>
        <SectionHeader
          icon={Target}
          title="Your Completion Progress"
          subtitle="How much of your Collection you have completed"
          color="#10b981"
        />

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex flex-1 flex-col justify-center">
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="stats-muted text-xs">
                Collection completion rate
              </span>

              <span className="text-lg font-bold text-emerald-400">
                {completionRate}%
              </span>
            </div>

            <div className="stats-track h-3 overflow-hidden rounded-full">
              <div
                className="h-full rounded-full bg-linear-to-r from-emerald-500 to-cyan-400 transition-all duration-700"
                style={{ width: `${completionRate}%` }}
              />
            </div>

            <p className="stats-subtle mt-3 text-xs">
              {completed} completed out of {totalAnime} anime in your Collection.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:w-64">
            <div className="rounded-xl border border-emerald-500/10 bg-emerald-500/5 p-3">
              <CheckCircle size={17} className="text-emerald-400" />

              <p className="stats-text mt-2 text-xl font-bold">
                {completed}
              </p>

              <p className="stats-subtle text-[10px]">
                Completed
              </p>
            </div>

            <div className="rounded-xl border border-blue-500/10 bg-blue-500/5 p-3">
              <Play size={17} className="text-blue-400" />

              <p className="stats-text mt-2 text-xl font-bold">
                {watching}
              </p>

              <p className="stats-subtle text-[10px]">
                Watching
              </p>
            </div>
          </div>
        </div>
      </Panel>

      {/* Completed watch time and episode information */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel>
          <SectionHeader
            icon={Clock}
            title="Time Spent Watching"
            subtitle="Estimated time spent on completed anime"
            color="#06b6d4"
          />

          <div className="rounded-xl border border-cyan-500/10 bg-linear-to-br from-cyan-500/9 to-blue-500/3 p-5">
            <p className="stats-muted text-xs">
              Your total completed-anime watch time
            </p>

            <p className="stats-text mt-2 wrap-break-words text-3xl font-bold tracking-tight sm:text-4xl">
              {watchTimeLabel}
            </p>

            <p className="stats-subtle mt-2 text-xs">
              Approximately {formatNumber(estimatedMinutes)} minutes
            </p>

            <div className="mt-5 flex items-center gap-2 text-[11px] text-cyan-400">
              <Activity size={14} />
              <span>Based on episodes completed</span>
            </div>
          </div>

          <p className="stats-subtle mt-3 text-[10px] leading-relaxed">
            Actual watch time may differ depending on episode length, recaps,
            openings, and endings.
          </p>
        </Panel>

        <Panel>
          <SectionHeader
            icon={Tv}
            title="Completed Episodes"
            subtitle="Episode progress across your completed anime"
            color="#3b82f6"
          />

          <div className="flex min-h-40 flex-col justify-center">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <p className="stats-text text-3xl font-bold">
                  {formatNumber(completedEpisodes)}
                </p>

                <p className="stats-subtle mt-1 text-xs">
                  Episodes recorded as watched
                </p>
              </div>

              <div className="rounded-xl bg-blue-500/10 p-3">
                <Tv size={23} className="text-blue-400" />
              </div>
            </div>

            <div className="stats-track h-2 overflow-hidden rounded-full">
              <div
                className="h-full rounded-full bg-linear-to-r from-blue-500 to-cyan-400 transition-all duration-700"
                style={{ width: `${completedEpisodeProgress}%` }}
              />
            </div>

            <p className="stats-subtle mt-3 text-[10px]">
              {completed} anime currently marked as Completed.
            </p>
          </div>
        </Panel>
      </div>

      {/* Completed genres */}
      <Panel>
        <SectionHeader
          icon={Tags}
          title="Your Completed Anime Genres"
          subtitle="Discover which genres appear most in the anime you finished"
          color="#a855f7"
        />

        {genreError ? (
          <div className="rounded-xl border border-amber-500/10 bg-amber-500/5 p-4">
            <p className="text-xs text-amber-500">
              Genre information is temporarily unavailable.
            </p>

            <p className="stats-subtle mt-1 text-[11px]">
              Your other statistics are still available. AniList may be
              temporarily rate-limiting requests.
            </p>
          </div>
        ) : topGenres.length ? (
          <div className="space-y-4">
            {topGenres.map((genre, index) => {
              const maxCount = Math.max(
                ...topGenres.map((item) => item.count),
                1
              )

              const percentage = (genre.count / maxCount) * 100

              return (
                <div key={genre.name}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="stats-subtle w-5 shrink-0 text-xs font-bold">
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      <span className="stats-text truncate text-xs font-medium">
                        {genre.name}
                      </span>
                    </div>

                    <span className="stats-muted shrink-0 text-xs font-semibold">
                      {genre.count} anime
                    </span>
                  </div>

                  <div className="stats-track ml-8 h-2 overflow-hidden rounded-full">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: COLORS[index % COLORS.length],
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="flex min-h-48 flex-col items-center justify-center text-center">
            <Tags size={30} className="stats-subtle" />

            <p className="stats-muted mt-3 text-sm font-medium">
              No completed anime genre data yet
            </p>

            <p className="stats-subtle mt-1 max-w-xs text-xs leading-5">
              Mark anime as Completed to see your genre preferences here.
            </p>
          </div>
        )}
      </Panel>

      {/* Genre chart */}
      {topGenres.length > 0 && (
        <Panel>
          <SectionHeader
            icon={BarChart3}
            title="Completed Genre Comparison"
            subtitle="Compare your most watched completed-anime genres"
            color="#3b82f6"
          />

          <div className="w-full min-w-0">
            <ResponsiveContainer width="100%" height={290}>
              <BarChart
                data={topGenres}
                layout="vertical"
                margin={{ top: 5, right: 12, left: 0, bottom: 5 }}
              >
                <CartesianGrid
                  stroke="rgba(128,128,128,0.15)"
                  horizontal={false}
                />

                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#9ca3af', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  type="category"
                  dataKey="name"
                  width={85}
                  tick={{ fill: '#9ca3af', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: 'rgba(59,130,246,0.06)' }}
                />

                <Bar
                  dataKey="count"
                  name="Completed Anime"
                  radius={[0, 6, 6, 0]}
                  maxBarSize={22}
                >
                  {topGenres.map((genre, index) => (
                    <Cell
                      key={genre.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      )}

      {/* Highest rated completed anime */}
      <Panel>
        <SectionHeader
          icon={Trophy}
          title="Your Highest-Rated Completed Anime"
          subtitle="Your top-rated anime among the titles you have finished"
          color="#f59e0b"
        />

        {topRatedAnime.length > 0 ? (
          <div className="space-y-3">
            {topRatedAnime.map((anime, index) => (
              <div
                key={anime.id}
                className="stats-raised flex min-w-0 items-center gap-3 rounded-xl border p-3 transition hover:border-amber-500/20"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-xs font-bold text-amber-400">
                  {index === 0 ? (
                    <Medal size={18} />
                  ) : (
                    `#${index + 1}`
                  )}
                </div>

                {anime.image_url ? (
                  <img
                    src={anime.image_url}
                    alt={anime.title}
                    loading="lazy"
                    className="h-14 w-10 shrink-0 rounded-md object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md bg-white/5">
                    <Film size={17} className="stats-subtle" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="stats-text line-clamp-2 text-xs font-semibold sm:text-sm">
                    {anime.title}
                  </p>

                  <p className="stats-subtle mt-1 text-[10px]">
                    Completed anime
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1 rounded-lg bg-amber-500/10 px-2.5 py-2">
                  <Star
                    size={13}
                    className="fill-amber-400 text-amber-400"
                  />

                  <span className="text-sm font-bold text-amber-400">
                    {Number(anime.rating).toFixed(1)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex min-h-40 flex-col items-center justify-center text-center">
            <Star size={30} className="stats-subtle" />

            <p className="stats-muted mt-3 text-sm font-medium">
              No ratings available
            </p>

            <p className="stats-subtle mt-1 text-xs">
              Rate your completed anime to see your favourites here.
            </p>
          </div>
        )}
      </Panel>

      {/* Overall Collection distribution */}
      <Panel>
        <SectionHeader
          icon={Activity}
          title="Overall Collection Overview"
          subtitle="A secondary look at all your Collection statuses"
          color="#ec4899"
        />

        {pieData.length > 0 ? (
          <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-2">
            <div className="relative min-w-0">
              <ResponsiveContainer width="100%" height={230}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {pieData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.color}
                      />
                    ))}
                  </Pie>

                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="stats-text text-3xl font-bold">
                  {totalAnime}
                </span>

                <span className="stats-subtle mt-1 text-[10px]">
                  Total anime
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {pieData.map((item) => (
                <div
                  key={item.name}
                  className="stats-raised flex min-w-0 items-center justify-between gap-2 rounded-lg border px-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />

                    <span className="stats-muted truncate text-[11px]">
                      {item.name}
                    </span>
                  </div>

                  <span className="stats-text text-xs font-bold">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex min-h-40 flex-col items-center justify-center text-center">
            <BarChart3 size={30} className="stats-subtle" />

            <p className="stats-muted mt-3 text-sm">
              No Collection data yet
            </p>
          </div>
        )}
      </Panel>

      {/* Status summary */}
      <Panel>
        <div className="mb-5 flex items-center justify-between gap-3">
          <SectionHeader
            icon={Award}
            title="Collection Summary"
            subtitle="Breakdown of all your anime statuses"
            color="#f59e0b"
          />

          <span className="stats-raised shrink-0 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold sm:text-xs">
            <span className="stats-text">{totalAnime} Total</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {STATUS_CONFIG.map((status) => {
            const Icon = status.icon
            const count = statusCounts[status.name]

            const percentage = totalAnime
              ? Math.round((count / totalAnime) * 100)
              : 0

            return (
              <div
                key={status.name}
                className="stats-raised min-w-0 rounded-xl border p-3 transition hover:border-white/15 sm:p-4"
              >
                <div className={`mb-3 inline-flex rounded-lg p-2 ${status.bg}`}>
                  <Icon size={17} className={status.text} />
                </div>

                <p className="stats-muted truncate text-xs">
                  {status.name}
                </p>

                <p className="stats-text mt-1 text-2xl font-bold">
                  {count}
                </p>

                <div className="stats-track mt-3 h-1.5 overflow-hidden rounded-full">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: status.color,
                    }}
                  />
                </div>

                <p className="stats-subtle mt-2 text-[10px]">
                  {percentage}% of collection
                </p>
              </div>
            )
          })}
        </div>
      </Panel>
    </div>
  )
}

export default Statistics
