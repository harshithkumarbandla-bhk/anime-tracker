
import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Play,
  Plus,
  Star,
  Flame,
  TrendingUp,
  Award,
  Compass,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

const ANILIST_API = 'https://graphql.anilist.co'

const HOME_QUERY = `
query {
  trending: Page(page: 1, perPage: 15) {
    media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
      id
      title { english romaji }
      coverImage { extraLarge large }
      bannerImage
      description(asHtml: false)
      episodes
      averageScore
      seasonYear
      format
    }
  }
  popular: Page(page: 1, perPage: 15) {
    media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
      id
      title { english romaji }
      coverImage { extraLarge large }
      bannerImage
      description(asHtml: false)
      episodes
      averageScore
      seasonYear
      format
    }
  }
  topRated: Page(page: 1, perPage: 15) {
    media(type: ANIME, sort: SCORE_DESC, isAdult: false) {
      id
      title { english romaji }
      coverImage { extraLarge large }
      bannerImage
      description(asHtml: false)
      episodes
      averageScore
      seasonYear
      format
    }
  }
}
`

function getTitle(anime) {
  return anime.title?.english || anime.title?.romaji || 'Unknown Anime'
}

function AnimeCard({ anime, rank }) {
  const image =
    anime.coverImage?.extraLarge ||
    anime.coverImage?.large

  return (
    <div className="group min-w-0">
      <NavLink to={`/anime/${anime.id}`} className="block">
        <div className="relative overflow-hidden rounded-xl border border-white/[0.07] bg-[#171820]">
          {image ? (
            <img
              src={image}
              alt={getTitle(anime)}
              loading="lazy"
              className="aspect-3/4 w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex aspect-3/4 items-center justify-center text-xs text-gray-500">
              No poster available
            </div>
          )}

          {rank && (
            <div className="absolute left-2 top-2 rounded-md border border-white/10 bg-black/75 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">
              #{rank}
            </div>
          )}

          {anime.averageScore > 0 && (
            <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded-md bg-black/85 px-2 py-1 text-[11px] font-semibold text-yellow-400 backdrop-blur">
              <Star size={11} fill="currentColor" />
              {(anime.averageScore / 10).toFixed(1)}
            </div>
          )}

          <div className="absolute inset-0 hidden items-end bg-linear-to-t from-black/90 via-black/20 to-transparent p-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:flex">
            <span className="flex w-full items-center justify-center gap-1.5 rounded-md bg-[#e50914] py-2 text-[11px] font-semibold text-white">
              <Play size={12} fill="currentColor" />
              View Details
            </span>
          </div>
        </div>

        <h3 className="mt-2 line-clamp-2 min-h-9 text-xs font-semibold leading-4 text-gray-200 transition-colors group-hover:text-[#ff454e] sm:text-sm sm:leading-5">
          {getTitle(anime)}
        </h3>

        <p className="mt-1 truncate text-[10px] text-gray-500 sm:text-xs">
          {anime.seasonYear || 'Anime'}
          {anime.format ? ` • ${anime.format}` : ''}
        </p>
      </NavLink>
    </div>
  )
}


function AnimeSection({ title, subtitle, icon: Icon, animeList }) {
  if (!animeList?.length) return null

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-500/15 bg-red-500/10">
            <Icon size={18} className="text-[#ff454e]" />
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white sm:text-lg">
              {title}
            </h2>
            <p className="mt-0.5 text-[10px] text-gray-500 sm:text-xs">
              {subtitle}
            </p>
          </div>
        </div>

        <NavLink
          to="/explore"
          className="shrink-0 text-[10px] font-semibold text-[#ff454e] transition hover:text-red-300 sm:text-xs"
        >
          Explore More →
        </NavLink>
      </div>

      <div className="flex gap-3 overflow-x-auto overflow-y-hidden pb-3 snap-x snap-mandatory touch-pan-x overscroll-x-contain scrollbar-hide sm:gap-4">
        {animeList.slice(0, 15).map((anime, index) => (
          <div
            key={anime.id}
            className="w-[42%] min-w-[42%] snap-start sm:w-[30%] sm:min-w-[30%] md:w-[23%] md:min-w-[23%] lg:w-[18%] lg:min-w-[18%] xl:w-[15%] xl:min-w-[15%]"
          >
            <AnimeCard
              anime={anime}
              rank={index + 1}
            />
          </div>
        ))}
      </div>
    </section>
  )
}


function Dashboard() {
  const [trending, setTrending] = useState([])
  const [popular, setPopular] = useState([])
  const [topRated, setTopRated] = useState([])
  const [featuredIndex, setFeaturedIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  const featuredAnime = trending.slice(0, 5)
  const featured = featuredAnime[featuredIndex]

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    async function fetchHomeAnime() {
      try {
        const response = await fetch(ANILIST_API, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ query: HOME_QUERY }),
          signal: controller.signal,
        })

        const result = await response.json()

        if (!response.ok || result.errors) {
          throw new Error(
            result.errors?.[0]?.message || 'Unable to load anime.'
          )
        }

        if (!result.data) {
          throw new Error('No anime data was returned.')
        }

        if (!isMounted) return

        setTrending(result.data.trending?.media || [])
        setPopular(result.data.popular?.media || [])
        setTopRated(result.data.topRated?.media || [])
        setFeaturedIndex(0)
        setError('')
      } catch (err) {
        if (isMounted && err.name !== 'AbortError') {
          setError(err.message || 'Something went wrong.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchHomeAnime()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [retryCount])

  useEffect(() => {
    if (featuredAnime.length < 2) return

    const interval = setInterval(() => {
      setFeaturedIndex((current) =>
        (current + 1) % featuredAnime.length
      )
    }, 5000)

    return () => clearInterval(interval)
  }, [featuredAnime.length])

  function showPreviousAnime() {
    if (!featuredAnime.length) return

    setFeaturedIndex((current) =>
      (current - 1 + featuredAnime.length) % featuredAnime.length
    )
  }

  function showNextAnime() {
    if (!featuredAnime.length) return

    setFeaturedIndex((current) =>
      (current + 1) % featuredAnime.length
    )
  }

  function handleRetry() {
    setError('')
    setLoading(true)
    setRetryCount((current) => current + 1)
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 size={34} className="animate-spin text-[#e50914]" />
        <p className="text-xs font-medium tracking-wide text-gray-400">
          DISCOVERING AMAZING ANIME...
        </p>
      </div>
    )
  }

  if (error && !trending.length) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
          <AlertCircle size={24} className="text-red-400" />
        </div>

        <h2 className="text-lg font-bold text-white">
          Unable to load anime
        </h2>

        <p className="max-w-md text-xs text-gray-400">{error}</p>

        <button
          type="button"
          onClick={handleRetry}
          className="rounded-lg bg-[#e50914] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-red-600"
        >
          Try Again
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-8 pb-10 sm:space-y-10">

      {/* FEATURED ANIME BANNER */}
      {featured && (
        <section className="relative -mx-3 -mt-3 min-h-122.5 overflow-hidden bg-[#101116] sm:-mx-5 sm:-mt-5 md:-mx-7 md:-mt-7 lg:-mx-8 lg:-mt-8 md:min-h-130">

          <img
            key={featured.id}
            src={
              featured.bannerImage ||
              featured.coverImage?.extraLarge ||
              featured.coverImage?.large
            }
            alt={getTitle(featured)}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          <div className="absolute inset-0 bg-linear-to-t from-[#08090d] via-[#08090d]/75 to-black/20 sm:bg-linear-to-r sm:from-[#08090d] sm:via-[#08090d]/85 sm:to-transparent" />

          <div className="absolute inset-0 bg-linear-to-b from-black/20 to-transparent" />

          <div
            key={`content-${featured.id}`}
            className="relative flex min-h-122.5 max-w-3xl flex-col justify-end px-4 pb-24 pt-24 sm:min-h-130 sm:p-8 sm:pb-24 md:p-12"
          >
            <div className="mb-3 flex w-fit items-center gap-2 rounded-full border border-red-500/30 bg-red-500/15 px-3 py-1.5 text-[10px] font-bold tracking-wide text-red-300 backdrop-blur">
              <Flame size={13} />
              TOP TRENDING #{featuredIndex + 1}
            </div>

            <h1 className="max-w-2xl text-2xl font-black leading-tight text-white drop-shadow-lg sm:text-4xl md:text-5xl lg:text-6xl">
              {getTitle(featured)}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-gray-300 sm:mt-4 sm:gap-3 sm:text-sm">
              {featured.seasonYear && <span>{featured.seasonYear}</span>}

              {featured.format && <span>• {featured.format}</span>}

              {featured.episodes && (
                <span>• {featured.episodes} Episodes</span>
              )}

              {featured.averageScore > 0 && (
                <span className="flex items-center gap-1 font-semibold text-yellow-400">
                  <Star size={13} fill="currentColor" />
                  {(featured.averageScore / 10).toFixed(1)}
                </span>
              )}
            </div>

            <p className="mt-3 line-clamp-4 max-w-xl text-xs leading-5 text-gray-300 sm:mt-5 sm:line-clamp-3 sm:text-sm sm:leading-6">
              {featured.description ||
                'Discover this popular anime and explore more details.'}
            </p>

            <div className="mt-5 flex flex-wrap gap-2 sm:mt-6 sm:gap-2.5">
              <NavLink
                to={`/anime/${featured.id}`}
                className="flex items-center gap-2 rounded-lg bg-[#e50914] px-4 py-3 text-xs font-bold text-white shadow-lg shadow-red-950/30 transition hover:bg-red-600 sm:px-5"
              >
                <Play size={15} fill="currentColor" />
                View Anime
              </NavLink>

              <NavLink
                to="/collection"
                className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-3 text-xs font-semibold text-white backdrop-blur transition hover:border-red-500/40 hover:bg-red-500/15 sm:px-4"
              >
                <Plus size={15} />
                My Collection
              </NavLink>
            </div>
          </div>

          {/* CAROUSEL CONTROLS */}
          {featuredAnime.length > 1 && (
            <div className="absolute bottom-5 right-4 z-20 flex items-center gap-2 sm:right-8 md:right-12">
              <button
                type="button"
                onClick={showPreviousAnime}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur transition hover:border-red-500 hover:bg-[#e50914]"
                aria-label="Previous anime"
              >
                <ChevronLeft size={17} />
              </button>

              <div className="flex items-center gap-1.5">
                {featuredAnime.map((anime, index) => (
                  <button
                    key={anime.id}
                    type="button"
                    onClick={() => setFeaturedIndex(index)}
                    aria-label={`Show ${getTitle(anime)}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      featuredIndex === index
                        ? 'w-6 bg-[#e50914]'
                        : 'w-1.5 bg-white/50 hover:bg-white'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={showNextAnime}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur transition hover:border-red-500 hover:bg-[#e50914]"
                aria-label="Next anime"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          )}
        </section>
      )}

      {/* DISCOVER HEADING */}
      <section className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="text-[10px] font-bold tracking-[0.2em] text-[#ff454e] sm:text-xs">
            YOUR ANIME DESTINATION
          </p>

          <h2 className="mt-2 text-xl font-bold leading-tight text-white sm:text-2xl md:text-3xl">
            Discover your next favourite.
          </h2>

          <p className="mt-2 text-xs leading-5 text-gray-500 sm:text-sm">
            Explore trending stories, legendary adventures and new worlds.
          </p>
        </div>

        <NavLink
          to="/explore"
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/4 px-3 py-3 text-xs font-semibold text-gray-200 transition hover:border-red-500/40 hover:bg-red-500/10 sm:w-auto sm:py-2.5"
        >
          <Compass size={15} className="text-[#ff454e]" />
          Search Anime
        </NavLink>
      </section>

      {/* ANIME RECOMMENDATIONS */}
      <AnimeSection
        title="Trending Anime"
        subtitle="What everyone is watching right now"
        icon={TrendingUp}
        animeList={trending}
      />

      <AnimeSection
        title="Popular Anime"
        subtitle="The most popular anime on AniList"
        icon={Flame}
        animeList={popular}
      />

      <AnimeSection
        title="Top Rated Anime"
        subtitle="Highly rated anime worth watching"
        icon={Award}
        animeList={topRated}
      />

      {/* EXPLORE BANNER */}
      <section className="overflow-hidden rounded-xl border border-red-500/20 bg-linear-to-r from-[#300609] via-[#19090d] to-[#101116] p-5 sm:p-8 md:p-10">
        <div className="max-w-2xl">
          <p className="text-[10px] font-bold tracking-[0.2em] text-red-300 sm:text-xs">
            FIND YOUR NEXT ADVENTURE
          </p>

          <h2 className="mt-3 text-xl font-bold text-white sm:text-2xl md:text-3xl">
            Not sure what to watch next?
          </h2>

          <p className="mt-3 text-xs leading-6 text-gray-400 sm:text-sm">
            Search thousands of anime and discover stories based on your interests.
          </p>

          <NavLink
            to="/explore"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#e50914] px-4 py-3 text-xs font-semibold text-white transition hover:bg-red-600"
          >
            <Compass size={15} />
            Discover Anime
          </NavLink>
        </div>
      </section>
    </div>
  )
}

export default Dashboard
