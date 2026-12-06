
import { useEffect, useState } from 'react'
import {
  BarChart3,
  TrendingUp,
  Tv,
  CheckCircle,
  Play,
  Clock,
  Pause,
  XCircle,
  Star,
  Loader2,
  Film,
  Tags,
  Timer,
  Target,
  Award,
  Layers3,
  Activity,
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

function formatNumber(value) {
  return Number(value || 0).toLocaleString()
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent,
  iconBg,
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0d0f17] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/15 hover:shadow-xl hover:shadow-black/20">
      <div
        className="absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-[0.07] blur-2xl transition-opacity group-hover:opacity-15"
        style={{ backgroundColor: accent }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-gray-400">{title}</p>

          <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {value}
          </h2>

          <p className="mt-2 text-[11px] text-gray-500">{subtitle}</p>
        </div>

        <div className={`rounded-xl p-3 ${iconBg}`}>
          <Icon size={21} style={{ color: accent }} />
        </div>
      </div>

      <div
        className="absolute bottom-0 left-0 h-0.5 w-0 transition-all duration-500 group-hover:w-full"
        style={{ backgroundColor: accent }}
      />
    </div>
  )
}

function SectionHeader({ icon: Icon, title, subtitle, color = '#e50914' }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <div
        className="rounded-xl p-2.5"
        style={{ backgroundColor: `${color}18` }}
      >
        <Icon size={19} style={{ color }} />
      </div>

      <div>
        <h2 className="text-sm font-bold text-white">{title}</h2>
        <p className="mt-0.5 text-[11px] text-gray-500">{subtitle}</p>
      </div>
    </div>
  )
}

function Panel({ children, className = '' }) {
  return (
    <div
      className={`min-w-0 rounded-2xl border border-white/[0.07] bg-[#0d0f17] p-5 ${className}`}
    >
      {children}
    </div>
  )
}

function Statistics() {
  const { user } = useAuth()

  const [animeList, setAnimeList] = useState([])
  const [genreCounts, setGenreCounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [genreLoading, setGenreLoading] = useState(false)
  const [error, setError] = useState('')
  const [genreError, setGenreError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function fetchGenres(animeIds) {
      const genreMap = {}

      for (let i = 0; i < animeIds.length; i += 50) {
        const ids = animeIds.slice(i, i + 50)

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

        let success = false
        let lastError = null

        for (let attempt = 0; attempt < 3; attempt++) {
          try {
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
              const delay = 2000 * (attempt + 1)
              await new Promise((resolve) => setTimeout(resolve, delay))
              continue
            }

            if (!response.ok) {
              throw new Error('Unable to load genre information.')
            }

            const result = await response.json()

            if (result.errors) {
              throw new Error('AniList could not load genre information.')
            }

            result.data?.Page?.media?.forEach((anime) => {
              anime.genres?.forEach((genre) => {
                genreMap[genre] = (genreMap[genre] || 0) + 1
              })
            })

            success = true
            break
          } catch (fetchError) {
            lastError = fetchError
            if (attempt < 2) {
              await new Promise((resolve) =>
                setTimeout(resolve, 1200 * (attempt + 1))
              )
            }
          }
        }

        if (!success) {
          throw lastError || new Error('Unable to load genres right now.')
        }

        // Small pause between batches to avoid hitting the API too quickly.
        if (i + 50 < animeIds.length) {
          await new Promise((resolve) => setTimeout(resolve, 1100))
        }
      }

      return Object.entries(genreMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
    }

    async function fetchStatistics() {
      if (!user?.id) {
        setAnimeList([])
        setGenreCounts([])
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')
      setGenreError('')
      setGenreCounts([])

      const { data, error: fetchError } = await supabase
        .from('anime')
        .select('*')
        .eq('user_id', user.id)

      if (!isMounted) return

      if (fetchError) {
        setError(fetchError.message)
        setAnimeList([])
        setLoading(false)
        return
      }

      const collection = data || []

      setAnimeList(collection)
      setLoading(false)

      const animeIds = [
        ...new Set(
          collection
            .map((anime) => Number(anime.anilist_id))
            .filter((id) => Number.isInteger(id) && id > 0)
        ),
      ]

      if (!animeIds.length) {
        setGenreCounts([])
        return
      }

      setGenreLoading(true)

      try {
        const genres = await fetchGenres(animeIds)

        if (isMounted) {
          setGenreCounts(genres)
        }
      } catch (genreFetchError) {
        if (isMounted) {
          setGenreError(genreFetchError.message)
        }
      } finally {
        if (isMounted) {
          setGenreLoading(false)
        }
      }
    }

    fetchStatistics()

    return () => {
      isMounted = false
    }
  }, [user?.id])

  // Collection statistics
  const totalAnime = animeList.length

  const completed = animeList.filter(
    (anime) => anime.status === 'Completed'
  ).length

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

  const totalEpisodesWatched = animeList.reduce(
    (total, anime) =>
      total + Math.max(0, Number(anime.episodes_watched) || 0),
    0
  )

  const totalEpisodes = animeList.reduce(
    (total, anime) =>
      total + Math.max(0, Number(anime.total_episodes) || 0),
    0
  )

  const remainingEpisodes = Math.max(
    0,
    totalEpisodes - totalEpisodesWatched
  )

  const ratedAnime = animeList.filter(
    (anime) =>
      anime.rating !== null &&
      anime.rating !== undefined &&
      Number(anime.rating) > 0
  )

  const averageRating = ratedAnime.length
    ? (
        ratedAnime.reduce(
          (total, anime) => total + Number(anime.rating),
          0
        ) / ratedAnime.length
      ).toFixed(1)
    : '0.0'

  const overallProgress = totalEpisodes
    ? Math.min(100, (totalEpisodesWatched / totalEpisodes) * 100)
    : 0

  // Estimate watch time using an average episode length of 24 minutes.
  const estimatedMinutes = totalEpisodesWatched * 24
  const watchHours = Math.floor(estimatedMinutes / 60)
  const watchDays = Math.floor(watchHours / 24)
  const remainingHours = watchHours % 24

  const watchTimeLabel =
    watchDays > 0
      ? `${watchDays}d ${remainingHours}h`
      : `${watchHours}h`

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
  const maxGenreCount = Math.max(
    ...topGenres.map((genre) => genre.count),
    1
  )

  const completionRate = totalAnime
    ? Math.round((completed / totalAnime) * 100)
    : 0

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2 size={34} className="mx-auto animate-spin text-red-500" />
          <p className="mt-4 text-sm text-gray-400">
            Preparing your anime analytics...
          </p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-6">
        <p className="font-semibold text-red-300">
          Unable to load statistics
        </p>
        <p className="mt-2 text-sm text-red-200/70">{error}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <div className="h-1 w-7 rounded-full bg-red-500" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-red-400">
              Your personal insights
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Statistics & Analytics
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Discover your anime habits, progress, and preferences.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-xl border border-white/[0.07] bg-[#0d0f17] px-3 py-2 sm:self-auto">
          <Activity size={15} className="text-emerald-400" />
          <span className="text-xs font-medium text-gray-300">
            Live collection overview
          </span>
        </div>
      </div>

      {/* Main statistics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Anime"
          value={formatNumber(totalAnime)}
          subtitle="Titles in your collection"
          icon={Film}
          accent="#a855f7"
          iconBg="bg-purple-500/10"
        />

        <StatCard
          title="Episodes Watched"
          value={formatNumber(totalEpisodesWatched)}
          subtitle="Your total viewing progress"
          icon={Tv}
          accent="#ec4899"
          iconBg="bg-pink-500/10"
        />

        <StatCard
          title="Estimated Watch Time"
          value={watchTimeLabel}
          subtitle="Based on 24 minutes per episode"
          icon={Timer}
          accent="#06b6d4"
          iconBg="bg-cyan-500/10"
        />

        <StatCard
          title="Completed Anime"
          value={formatNumber(completed)}
          subtitle={`${completionRate}% of your collection`}
          icon={CheckCircle}
          accent="#10b981"
          iconBg="bg-emerald-500/10"
        />

        <StatCard
          title="Currently Watching"
          value={formatNumber(watching)}
          subtitle="Anime you're watching now"
          icon={Play}
          accent="#3b82f6"
          iconBg="bg-blue-500/10"
        />

        <StatCard
          title="Average Rating"
          value={`${averageRating}/10`}
          subtitle={`Based on ${ratedAnime.length} rated titles`}
          icon={Star}
          accent="#f59e0b"
          iconBg="bg-amber-500/10"
        />
      </div>

      {/* Progress and watch time */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <div className="mb-5 flex items-center justify-between gap-3">
            <SectionHeader
              icon={TrendingUp}
              title="Episode Progress"
              subtitle="Your overall watching progress"
              color="#10b981"
            />

            <span className="rounded-lg bg-emerald-500/10 px-3 py-1.5 text-sm font-bold text-emerald-400">
              {overallProgress.toFixed(1)}%
            </span>
          </div>

          <div className="mb-5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-gray-400">Overall completion</span>
              <span className="font-semibold text-white">
                {formatNumber(totalEpisodesWatched)} / {formatNumber(totalEpisodes)}
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-white/6">
              <div
                className="h-full rounded-full bg-linear-to-r from-emerald-500 to-cyan-400 transition-all duration-700"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/5 bg-white/2.5 p-4">
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle size={16} />
                <span className="text-xs font-medium">Watched</span>
              </div>
              <p className="mt-2 text-xl font-bold text-white">
                {formatNumber(totalEpisodesWatched)}
              </p>
              <p className="mt-1 text-[10px] text-gray-500">
                Episodes completed
              </p>
            </div>

            <div className="rounded-xl border border-white/5 bg-white/2.5 p-4">
              <div className="flex items-center gap-2 text-blue-400">
                <Target size={16} />
                <span className="text-xs font-medium">Remaining</span>
              </div>
              <p className="mt-2 text-xl font-bold text-white">
                {formatNumber(remainingEpisodes)}
              </p>
              <p className="mt-1 text-[10px] text-gray-500">
                Episodes left in your listed anime
              </p>
            </div>
          </div>
        </Panel>

        <Panel>
          <SectionHeader
            icon={Clock}
            title="Time Invested"
            subtitle="Estimated time spent watching"
            color="#06b6d4"
          />

          <div className="flex min-h-38.75 flex-col justify-center rounded-xl border border-cyan-500/10 bg-linear-to-br from-cyan-500/9 to-blue-500/3 p-5">
            <p className="text-xs text-gray-400">Total watch time</p>

            <p className="mt-2 text-3xl font-bold tracking-tight text-white">
              {watchTimeLabel}
            </p>

            <p className="mt-2 text-xs text-gray-500">
              Approximately {formatNumber(estimatedMinutes)} minutes
            </p>

            <div className="mt-4 flex items-center gap-2 text-[11px] text-cyan-400">
              <Activity size={14} />
              <span>Based on episodes watched</span>
            </div>
          </div>

          <p className="mt-3 text-[10px] leading-relaxed text-gray-500">
            Actual watch time may differ depending on episode length, recaps,
            openings, and endings.
          </p>
        </Panel>
      </div>

      {/* Genre analytics and collection distribution */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel>
          <SectionHeader
            icon={Tags}
            title="Your Anime Genres"
            subtitle="Most common genres in your collection"
            color="#a855f7"
          />

          {genreLoading ? (
            <div className="flex h-64 flex-col items-center justify-center">
              <Loader2 className="animate-spin text-purple-400" size={27} />
              <p className="mt-3 text-xs text-gray-500">
                Analyzing your anime genres...
              </p>
            </div>
          ) : genreError ? (
            <div className="rounded-xl border border-amber-500/10 bg-amber-500/4 p-4">
              <p className="text-xs text-amber-300">
                Genre information is temporarily unavailable.
              </p>
              <p className="mt-1 text-[11px] text-gray-500">
                Your other statistics are still available. Try again later.
              </p>
            </div>
          ) : topGenres.length ? (
            <div className="space-y-4">
              {topGenres.map((genre, index) => {
                const percentage = (genre.count / maxGenreCount) * 100

                return (
                  <div key={genre.name}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="w-5 text-xs font-bold text-gray-600">
                          {String(index + 1).padStart(2, '0')}
                        </span>

                        <span className="truncate text-xs font-medium text-gray-200">
                          {genre.name}
                        </span>
                      </div>

                      <span className="shrink-0 text-xs font-semibold text-gray-400">
                        {genre.count} anime
                      </span>
                    </div>

                    <div className="ml-8 h-2 overflow-hidden rounded-full bg-white/5">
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
            <div className="flex h-56 flex-col items-center justify-center text-center">
              <Tags size={30} className="text-gray-600" />
              <p className="mt-3 text-sm font-medium text-gray-400">
                No genre data yet
              </p>
              <p className="mt-1 text-xs text-gray-600">
                Add anime to your collection to see genre analytics.
              </p>
            </div>
          )}
        </Panel>

        <Panel>
          <SectionHeader
            icon={BarChart3}
            title="Collection Distribution"
            subtitle="How your anime collection is organized"
            color="#ec4899"
          />

          {pieData.length ? (
            <>
              <div className="relative">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="48%"
                      innerRadius={65}
                      outerRadius={94}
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

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-2">
                  <span className="text-3xl font-bold text-white">
                    {totalAnime}
                  </span>
                  <span className="mt-1 text-[10px] text-gray-500">
                    Total anime
                  </span>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-3">
                {pieData.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white/2.5 px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate text-[11px] text-gray-400">
                        {item.name}
                      </span>
                    </div>

                    <span className="text-xs font-bold text-white">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex h-56 flex-col items-center justify-center text-center">
              <BarChart3 size={30} className="text-gray-600" />
              <p className="mt-3 text-sm text-gray-400">
                No collection data yet
              </p>
            </div>
          )}
        </Panel>
      </div>

      {/* Genre comparison chart */}
      {topGenres.length > 0 && (
        <Panel>
          <SectionHeader
            icon={Layers3}
            title="Genre Comparison"
            subtitle="Compare the number of anime across your top genres"
            color="#3b82f6"
          />

          <ResponsiveContainer width="100%" height={290}>
            <BarChart
              data={topGenres}
              margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
            >
              <CartesianGrid
                stroke="rgba(255,255,255,0.05)"
                vertical={false}
              />

              <XAxis
                dataKey="name"
                tick={{ fill: '#9ca3af', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                interval={0}
              />

              <YAxis
                allowDecimals={false}
                tick={{ fill: '#6b7280', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ fill: 'rgba(59,130,246,0.06)' }}
              />

              <Bar
                dataKey="count"
                name="Anime"
                radius={[6, 6, 0, 0]}
                maxBarSize={48}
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
        </Panel>
      )}

      {/* Collection summary */}
      <Panel>
        <div className="mb-5 flex items-center justify-between gap-3">
          <SectionHeader
            icon={Award}
            title="Collection Summary"
            subtitle="A complete breakdown of your anime statuses"
            color="#f59e0b"
          />

          <span className="rounded-lg border border-white/[0.07] bg-white/3 px-3 py-1.5 text-xs font-bold text-gray-300">
            {totalAnime} Total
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
                className="rounded-xl border border-white/5 bg-white/2 p-4 transition hover:border-white/10"
              >
                <div
                  className={`mb-3 inline-flex rounded-lg p-2 ${status.bg}`}
                >
                  <Icon size={17} className={status.text} />
                </div>

                <p className="text-xs text-gray-400">{status.name}</p>

                <p className="mt-1 text-2xl font-bold text-white">
                  {count}
                </p>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/6">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: status.color,
                    }}
                  />
                </div>

                <p className="mt-2 text-[10px] text-gray-500">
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
