
import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Play,
  Star,
  Flame,
  TrendingUp,
  Award,
  Compass,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Sparkles,
  Tv,
  RotateCw,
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
  return anime?.title?.english || anime?.title?.romaji || 'Unknown Anime'
}

function getPoster(anime) {
  return anime?.coverImage?.extraLarge || anime?.coverImage?.large || ''
}

/* --------------------------------------------------
   THEME STYLES
-------------------------------------------------- */

const DASHBOARD_STYLES = `
.dashboard-page {
  --dash-bg: #f5f6fa;
  --dash-surface: #ffffff;
  --dash-raised: #f0f1f5;
  --dash-card: #ffffff;
  --dash-text: #191b26;
  --dash-muted: #555b6b;
  --dash-subtle: #777e8e;
  --dash-border: #e4e6ed;
  --dash-accent: #d71925;
  --dash-accent-soft: #fff0f1;
  --dash-shadow: 0 12px 35px rgba(25,30,50,.07);
  min-width: 0;
  color: var(--dash-text);
}

html[data-theme="light"] .dashboard-page {
  --dash-bg: #f5f6fa;
  --dash-surface: #ffffff;
  --dash-raised: #f0f1f5;
  --dash-card: #ffffff;
  --dash-text: #191b26;
  --dash-muted: #555b6b;
  --dash-subtle: #777e8e;
  --dash-border: #e4e6ed;
  --dash-accent: #d71925;
  --dash-accent-soft: #fff0f1;
  --dash-shadow: 0 12px 35px rgba(25,30,50,.07);
}

html[data-theme="dark"] .dashboard-page {
  --dash-bg: #08090d;
  --dash-surface: #11131b;
  --dash-raised: #1b1e29;
  --dash-card: #141722;
  --dash-text: #f4f4f5;
  --dash-muted: #b0b3bf;
  --dash-subtle: #858a99;
  --dash-border: #292c38;
  --dash-accent: #ff4554;
  --dash-accent-soft: #30151b;
  --dash-shadow: 0 15px 40px rgba(0,0,0,.22);
}

html[data-theme="red"] .dashboard-page {
  --dash-bg: #fff5f6;
  --dash-surface: #ffffff;
  --dash-raised: #fff0f1;
  --dash-card: #ffffff;
  --dash-text: #35151b;
  --dash-muted: #76545b;
  --dash-subtle: #98767d;
  --dash-border: #f1d9dd;
  --dash-accent: #e11d36;
  --dash-accent-soft: #fff0f2;
  --dash-shadow: 0 12px 35px rgba(120,20,40,.07);
}

.dashboard-page,
.dashboard-page * {
  box-sizing: border-box;
}

.dashboard-page .dash-surface {
  background: var(--dash-surface) !important;
}

.dashboard-page .dash-raised {
  background: var(--dash-raised) !important;
}

.dashboard-page .dash-text {
  color: var(--dash-text) !important;
}

.dashboard-page .dash-muted {
  color: var(--dash-muted) !important;
}

.dashboard-page .dash-subtle {
  color: var(--dash-subtle) !important;
}

.dashboard-page .dash-accent {
  color: var(--dash-accent) !important;
}

.dashboard-page .dash-border {
  border-color: var(--dash-border) !important;
}

.dashboard-page .dash-accent-surface {
  background: var(--dash-accent-soft) !important;
}

.dashboard-page .dash-button {
  background: var(--dash-accent) !important;
  color: #ffffff !important;
}

.dashboard-page .dash-button-secondary {
  background: var(--dash-surface) !important;
  color: var(--dash-text) !important;
  border: 1px solid var(--dash-border) !important;
}

.dashboard-page .dash-button-secondary:hover {
  border-color: var(--dash-accent) !important;
  background: var(--dash-accent-soft) !important;
}

/* ANIME CARDS */

.dashboard-page .dash-anime-card {
  color: var(--dash-text);
  transition: transform .25s ease, box-shadow .25s ease;
}

.dashboard-page .dash-anime-card:hover {
  transform: translateY(-4px);
}

.dashboard-page .dash-anime-card:focus-visible {
  outline: 2px solid var(--dash-accent);
  outline-offset: 4px;
}

.dashboard-page .dash-poster {
  background: var(--dash-raised);
  border: 1px solid var(--dash-border);
}

.dashboard-page .dash-poster-image {
  transition: transform .45s ease;
}

.dashboard-page .dash-anime-card:hover .dash-poster-image {
  transform: scale(1.045);
}

/* RANK AND RATING BADGES */

.dashboard-page .dash-rank,
.dashboard-page .dash-rating {
  background: var(--dash-surface) !important;
  color: var(--dash-text) !important;
  border: 1px solid var(--dash-border) !important;
  box-shadow: 0 2px 8px rgba(0,0,0,.08);
}

/* WIDE TOP 5 CARD */

.dashboard-page .dash-featured {
  display: grid;
  grid-template-columns: minmax(155px, 235px) minmax(0, 1fr);
  align-items: stretch;
  overflow: hidden;
  background: var(--dash-surface) !important;
  border: 1px solid var(--dash-border) !important;
  border-radius: 18px;
  box-shadow: var(--dash-shadow);
  min-height: 330px;
}

.dashboard-page .dash-featured-image {
  position: relative;
  width: 100%;
  min-height: 330px;
  overflow: hidden;
  background: var(--dash-raised);
}

.dashboard-page .dash-featured-image img {
  display: block;
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  object-fit: cover;
  object-position: center top;
}

.dashboard-page .dash-featured-content {
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
  padding: 28px 32px;
  background: var(--dash-surface) !important;
  color: var(--dash-text) !important;
}

.dashboard-page .dash-featured-content h2 {
  color: var(--dash-text) !important;
}

.dashboard-page .dash-featured-content p,
.dashboard-page .dash-featured-content .dash-meta {
  color: var(--dash-muted) !important;
}

.dashboard-page .dash-featured-controls button {
  color: var(--dash-text) !important;
  background: var(--dash-surface) !important;
  border: 1px solid var(--dash-border) !important;
}

.dashboard-page .dash-featured-controls button:hover {
  border-color: var(--dash-accent) !important;
  color: var(--dash-accent) !important;
}

/* FEATURED VIEW DETAILS BUTTON */

.dashboard-page .dash-featured-actions {
  display: flex;
  align-items: center;
  margin-top: 20px;
}

.dashboard-page .dash-featured-actions a {
  display: inline-flex;
  width: fit-content;
  min-width: 145px;
  min-height: 42px;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 10px 20px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 700;
}

/* HORIZONTAL SCROLL */

.dashboard-page .dash-row {
  scrollbar-width: none;
  scroll-behavior: smooth;
  overscroll-behavior-x: contain;
}

.dashboard-page .dash-row::-webkit-scrollbar {
  display: none;
}

/* SKELETON - MATCH OTHER PAGES */

.dashboard-page .dash-skeleton {
  position: relative;
  overflow: hidden;
  background: var(--dash-raised);
  isolation: isolate;
}

.dashboard-page .dash-skeleton::after {
  content: "";
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background: linear-gradient(
    90deg,
    transparent,
    var(--dash-border),
    transparent
  );
  animation: dashShimmer 1.45s ease-in-out infinite;
}

@keyframes dashShimmer {
  to {
    transform: translateX(100%);
  }
}

/* MOBILE */

@media (max-width: 639px) {
  .dashboard-page .dash-featured {
    grid-template-columns: 112px minmax(0, 1fr);
    min-height: 0;
    border-radius: 14px;
  }

  .dashboard-page .dash-featured-image {
    min-height: 0;
    height: auto;
    aspect-ratio: 2 / 3;
    align-self: start;
  }

  .dashboard-page .dash-featured-image img {
    object-fit: cover;
    object-position: center top;
  }

  .dashboard-page .dash-featured-content {
    padding: 13px 12px;
    justify-content: flex-start;
  }

  .dashboard-page .dash-featured-content h2 {
    font-size: 17px;
    line-height: 1.25;
  }

  .dashboard-page .dash-featured-content p {
    font-size: 11px;
    line-height: 1.55;
    margin-top: 8px;
  }

  .dashboard-page .dash-featured-content .dash-meta {
    margin-top: 8px;
    gap: 5px 9px;
    font-size: 10px;
  }

  .dashboard-page .dash-featured-content .dash-featured-actions {
    margin-top: 12px;
  }

  .dashboard-page .dash-featured-content .dash-featured-actions a {
    width: 100%;
    min-width: 0;
    min-height: 36px;
    padding: 8px 10px;
    font-size: 10px;
  }

  .dashboard-page .dash-featured-content .dash-featured-controls {
    margin-top: 12px;
  }

  .dashboard-page .dash-featured-content .dash-featured-controls button {
    width: 27px;
    height: 27px;
  }

  .dashboard-page .dash-anime-card:hover {
    transform: none;
  }
}

@media (min-width: 640px) and (max-width: 900px) {
  .dashboard-page .dash-featured {
    grid-template-columns: 190px minmax(0, 1fr);
    min-height: 290px;
  }

  .dashboard-page .dash-featured-image {
    min-height: 290px;
  }

  .dashboard-page .dash-featured-content {
    padding: 22px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dashboard-page .dash-skeleton::after {
    animation: none;
  }

  .dashboard-page *,
  .dashboard-page *::before,
  .dashboard-page *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
`

/* --------------------------------------------------
   POSTER FALLBACK
-------------------------------------------------- */

function PosterFallback() {
  return (
    <div className="dash-raised flex aspect-3/4 w-full items-center justify-center">
      <div className="flex flex-col items-center gap-2">
        <Tv size={25} className="dash-subtle" />
        <span className="dash-subtle text-[10px]">No poster available</span>
      </div>
    </div>
  )
}

/* --------------------------------------------------
   ANIME CARD
-------------------------------------------------- */

function AnimeCard({ anime, rank }) {
  const [imageFailed, setImageFailed] = useState(false)
  const image = getPoster(anime)

  return (
    <NavLink
      to={`/anime/${anime.id}`}
      className="dash-anime-card group block min-w-0 rounded-xl"
      aria-label={`View ${getTitle(anime)}`}
    >
      <div className="dash-poster relative aspect-3/4 overflow-hidden rounded-xl">
        {image && !imageFailed ? (
          <img
            src={image}
            alt={getTitle(anime)}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
            className="dash-poster-image h-full w-full object-cover"
          />
        ) : (
          <PosterFallback />
        )}

        {rank && (
          <span className="dash-rank absolute left-2 top-2 rounded-md px-2 py-1 text-[10px] font-bold">
            #{rank}
          </span>
        )}

        {anime.averageScore > 0 && (
          <span className="dash-rating absolute bottom-2 right-2 flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold">
            <Star size={11} fill="currentColor" className="text-yellow-500" />
            {(anime.averageScore / 10).toFixed(1)}
          </span>
        )}

        <div className="absolute inset-0 hidden items-center justify-center bg-black/35 opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:flex">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black">
            <Play size={17} fill="currentColor" />
          </span>
        </div>
      </div>

      <div className="mt-2.5 min-w-0 px-0.5">
        <h3 className="dash-text line-clamp-2 text-xs font-semibold leading-5 sm:text-sm">
          {getTitle(anime)}
        </h3>

        <div className="dash-subtle mt-1 flex items-center gap-1.5 overflow-hidden text-[10px] sm:text-xs">
          <span className="shrink-0">
            {anime.seasonYear || 'Anime'}
          </span>
          {anime.format && (
            <>
              <span>·</span>
              <span className="truncate">{anime.format}</span>
            </>
          )}
        </div>
      </div>
    </NavLink>
  )
}

/* --------------------------------------------------
   SKELETONS
-------------------------------------------------- */

function AnimeCardSkeleton() {
  return (
    <div className="min-w-0">
      <div className="dash-skeleton aspect-3/4 rounded-xl" />
      <div className="dash-skeleton mt-3 h-3 w-4/5 rounded" />
      <div className="dash-skeleton mt-2 h-2.5 w-2/5 rounded" />
    </div>
  )
}

function AnimeSectionSkeleton() {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="dash-skeleton h-10 w-10 rounded-xl" />
        <div className="flex-1 space-y-2">
          <div className="dash-skeleton h-4 w-36 rounded" />
          <div className="dash-skeleton h-3 w-48 max-w-full rounded" />
        </div>
      </div>

      <div className="flex gap-3 overflow-hidden sm:gap-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="w-[39%] min-w-[39%] sm:w-[24%] sm:min-w-[24%] md:w-[19%] md:min-w-[19%] lg:w-[15%] lg:min-w-[15%]"
          >
            <AnimeCardSkeleton />
          </div>
        ))}
      </div>
    </section>
  )
}

/* --------------------------------------------------
   SECTION HEADING
-------------------------------------------------- */

function SectionHeading({ title, subtitle, icon: Icon }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="dash-accent-surface flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
          <Icon size={19} className="dash-accent" />
        </div>

        <div className="min-w-0">
          <h2 className="dash-text text-base font-bold tracking-tight sm:text-lg">
            {title}
          </h2>
          <p className="dash-muted mt-0.5 text-[10px] sm:text-xs">
            {subtitle}
          </p>
        </div>
      </div>

      <NavLink
        to="/explore"
        className="dash-accent flex shrink-0 items-center gap-1 text-[11px] font-semibold sm:text-xs"
      >
        View all
        <ArrowRight size={14} />
      </NavLink>
    </div>
  )
}

/* --------------------------------------------------
   ANIME SECTION
-------------------------------------------------- */

function AnimeSection({ title, subtitle, icon: Icon, animeList }) {
  const [scrollPosition, setScrollPosition] = useState(0)
  const [maxScroll, setMaxScroll] = useState(false)

  const rowId = `anime-row-${title.toLowerCase().replaceAll(' ', '-')}`

  function updateScrollState(element) {
    if (!element) return

    setScrollPosition(element.scrollLeft)
    setMaxScroll(
      element.scrollWidth - element.clientWidth - element.scrollLeft > 5,
    )
  }

  function scrollRow(direction) {
    const element = document.getElementById(rowId)
    if (!element) return

    element.scrollBy({
      left: direction * Math.max(element.clientWidth * 0.8, 220),
      behavior: 'smooth',
    })
  }

  if (!animeList?.length) return null

  return (
    <section className="space-y-4">
      <SectionHeading title={title} subtitle={subtitle} icon={Icon} />

      <div className="group/row relative">
        <div
          id={rowId}
          className="dash-row flex snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden pb-3 sm:gap-4"
          onScroll={(event) => updateScrollState(event.currentTarget)}
        >
          {animeList.slice(0, 15).map((anime, index) => (
            <div
              key={anime.id}
              className="w-[39%] min-w-[39%] snap-start sm:w-[24%] sm:min-w-[24%] md:w-[19%] md:min-w-[19%] lg:w-[15%] lg:min-w-[15%] xl:w-[13%] xl:min-w-[13%]"
            >
              <AnimeCard anime={anime} rank={index + 1} />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollRow(-1)}
          aria-label={`Scroll ${title} left`}
          className="dash-surface dash-border absolute -left-3 top-[35%] z-10 hidden h-10 w-10 items-center justify-center rounded-full border shadow-lg md:flex"
          style={{
            opacity: scrollPosition > 5 ? 1 : 0,
            pointerEvents: scrollPosition > 5 ? 'auto' : 'none',
          }}
        >
          <ChevronLeft size={19} className="dash-text" />
        </button>

        <button
          type="button"
          onClick={() => scrollRow(1)}
          aria-label={`Scroll ${title} right`}
          className="dash-surface dash-border absolute -right-3 top-[35%] z-10 hidden h-10 w-10 items-center justify-center rounded-full border shadow-lg md:flex"
          style={{
            opacity: maxScroll ? 1 : 0,
            pointerEvents: maxScroll ? 'auto' : 'none',
          }}
        >
          <ChevronRight size={19} className="dash-text" />
        </button>
      </div>
    </section>
  )
}

/* --------------------------------------------------
   FEATURED TOP 5
-------------------------------------------------- */

function FeaturedHero({ animeList }) {
  const [featuredIndex, setFeaturedIndex] = useState(0)

  const featuredAnime = animeList.slice(0, 5)
  const featured = featuredAnime[featuredIndex]

  useEffect(() => {
    if (featuredAnime.length < 2) return

    const interval = setInterval(() => {
      setFeaturedIndex((current) => (
        current + 1
      ) % featuredAnime.length)
    }, 6500)

    return () => clearInterval(interval)
  }, [featuredAnime.length])

  function showPrevious() {
    setFeaturedIndex((current) =>
      (current - 1 + featuredAnime.length) % featuredAnime.length,
    )
  }

  function showNext() {
    setFeaturedIndex((current) =>
      (current + 1) % featuredAnime.length,
    )
  }

  if (!featured) return null

  const poster = getPoster(featured)

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="dash-accent flex items-center gap-2 text-[10px] font-bold tracking-[.18em]">
            <Flame size={14} />
            FEATURED PICKS
          </div>

          <h2 className="dash-text mt-1 text-lg font-bold sm:text-xl">
            Top 5 Trending Anime
          </h2>
        </div>

        <span className="dash-muted text-xs font-medium">
          {featuredIndex + 1} / {featuredAnime.length}
        </span>
      </div>

      <div className="dash-featured">
        <FeaturedPoster
          key={featured.id}
          poster={poster}
          title={getTitle(featured)}
        />

        <div className="dash-featured-content">
          <div className="dash-accent-surface mb-3 flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-bold">
            <Flame size={13} />
            TRENDING #{featuredIndex + 1}
          </div>

          <h2 className="text-xl font-black leading-tight tracking-tight sm:text-2xl lg:text-3xl">
            {getTitle(featured)}
          </h2>

          <div className="dash-meta mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
            {featured.seasonYear && <span>{featured.seasonYear}</span>}
            {featured.format && <span>{featured.format}</span>}
            {featured.episodes && <span>{featured.episodes} Episodes</span>}

            {featured.averageScore > 0 && (
              <span className="flex items-center gap-1 font-bold text-yellow-600">
                <Star size={13} fill="currentColor" />
                {(featured.averageScore / 10).toFixed(1)}
              </span>
            )}
          </div>

          <p className="dash-muted mt-3 line-clamp-3 text-xs leading-6 sm:text-sm">
            {featured.description
              ? featured.description.replace(/<[^>]*>/g, '')
              : 'Discover this anime and explore its story.'}
          </p>

          {/* Only one action: View Details */}
          <div className="dash-featured-actions">
            <NavLink
              to={`/anime/${featured.id}`}
              className="dash-button transition hover:brightness-110"
            >
              View Details
              <ArrowRight size={15} />
            </NavLink>
          </div>

          <div className="dash-featured-controls mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={showPrevious}
              aria-label="Previous featured anime"
              className="flex h-8 w-8 items-center justify-center rounded-full"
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
                  aria-current={featuredIndex === index ? 'true' : undefined}
                  className="h-2 rounded-full transition-all"
                  style={{
                    width: featuredIndex === index ? 22 : 7,
                    background: featuredIndex === index
                      ? 'var(--dash-accent)'
                      : 'var(--dash-border)',
                    border: 0,
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={showNext}
              aria-label="Next featured anime"
              className="flex h-8 w-8 items-center justify-center rounded-full"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function FeaturedPoster({ poster, title }) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <div className="dash-featured-image">
      {poster && !imageFailed ? (
        <img
          src={poster}
          alt={title}
          fetchPriority="high"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="dash-raised flex h-full min-h-50 items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <Tv size={30} className="dash-subtle" />
            <span className="dash-subtle text-xs">
              Poster unavailable
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

/* --------------------------------------------------
   HERO SKELETON
-------------------------------------------------- */

function HeroSkeleton() {
  return (
    <div className="dash-surface overflow-hidden rounded-2xl border dash-border">
      <div className="grid grid-cols-[112px_minmax(0,1fr)] sm:grid-cols-[190px_minmax(0,1fr)]">
        <div className="dash-skeleton aspect-2/3 sm:aspect-auto sm:min-h-72.5" />
        <div className="space-y-4 p-4 sm:p-7">
          <div className="dash-skeleton h-5 w-28 rounded-full" />
          <div className="dash-skeleton h-8 w-4/5 rounded" />
          <div className="dash-skeleton h-3 w-2/5 rounded" />
          <div className="dash-skeleton h-3 w-full rounded" />
          <div className="dash-skeleton h-3 w-4/5 rounded" />
          <div className="dash-skeleton mt-5 h-10 w-32 rounded-xl" />
        </div>
      </div>
    </div>
  )
}

/* --------------------------------------------------
   ERROR STATE
-------------------------------------------------- */

function DashboardError({ error, onRetry }) {
  return (
    <div className="dash-surface flex min-h-[45vh] flex-col items-center justify-center rounded-2xl border dash-border px-4 text-center">
      <div className="dash-accent-surface flex h-14 w-14 items-center justify-center rounded-2xl">
        <AlertCircle size={27} className="dash-accent" />
      </div>

      <h2 className="dash-text mt-5 text-xl font-bold">
        Something went wrong
      </h2>

      <p className="dash-muted mt-2 max-w-md text-sm leading-6">
        {error}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="dash-button mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-bold"
      >
        <RotateCw size={15} />
        Try Again
      </button>
    </div>
  )
}

function DashboardEmpty({ onRetry }) {
  return (
    <div className="dash-surface flex flex-col items-center justify-center rounded-2xl border dash-border p-8 text-center">
      <div className="dash-accent-surface flex h-14 w-14 items-center justify-center rounded-2xl">
        <Tv size={26} className="dash-accent" />
      </div>

      <h2 className="dash-text mt-5 text-lg font-bold">
        Nothing to discover right now
      </h2>

      <p className="dash-muted mt-2 max-w-sm text-xs leading-6">
        We couldn't find any anime recommendations. Try refreshing the data.
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="dash-button mt-5 rounded-xl px-5 py-3 text-xs font-bold"
      >
        Refresh Recommendations
      </button>
    </div>
  )
}

/* --------------------------------------------------
   DASHBOARD
-------------------------------------------------- */

function Dashboard() {
  const [trending, setTrending] = useState([])
  const [popular, setPopular] = useState([])
  const [topRated, setTopRated] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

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
            result.errors?.[0]?.message || 'Unable to load anime.',
          )
        }

        if (!result.data) {
          throw new Error('No anime data was returned.')
        }

        if (!isMounted) return

        setTrending(result.data.trending?.media || [])
        setPopular(result.data.popular?.media || [])
        setTopRated(result.data.topRated?.media || [])
        setError('')
      } catch (err) {
        if (isMounted && err.name !== 'AbortError') {
          setError(
            err.message?.includes('Failed to fetch')
              ? 'Unable to connect to AniList. Please check your internet connection.'
              : err.message || 'Something went wrong while loading anime.',
          )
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

  function handleRetry() {
    setError('')
    setLoading(true)
    setRetryCount((current) => current + 1)
  }

  const hasAnime =
    trending.length > 0 ||
    popular.length > 0 ||
    topRated.length > 0

  return (
    <>
      <style>{DASHBOARD_STYLES}</style>

      <main className="dashboard-page min-w-0 space-y-8 pb-10 sm:space-y-10">
        {/* INTRODUCTION */}

        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <div className="dash-accent mb-2 flex items-center gap-2 text-[10px] font-bold tracking-[.2em] sm:text-xs">
              <Sparkles size={14} />
              YOUR ANIME UNIVERSE
            </div>

            <h1 className="dash-text text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl">
              Discover something <span className="dash-accent">amazing.</span>
            </h1>

            <p className="dash-muted mt-2 max-w-xl text-xs leading-6 sm:text-sm">
              Explore trending stories, find your next favourite and dive into new worlds.
            </p>
          </div>

          <NavLink
            to="/explore"
            className="dash-button-secondary inline-flex min-h-10 w-fit shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <Compass size={15} className="dash-accent" />
            Explore Anime
            <ArrowRight size={14} />
          </NavLink>
        </section>

        {/* LOADING */}

        {loading && (
          <>
            <HeroSkeleton />
            <AnimeSectionSkeleton />
            <AnimeSectionSkeleton />
            <AnimeSectionSkeleton />
          </>
        )}

        {/* ERROR */}

        {!loading && error && !hasAnime && (
          <DashboardError error={error} onRetry={handleRetry} />
        )}

        {/* CONTENT */}

        {!loading && (
          <>
            {error && hasAnime && (
              <div className="dash-accent-surface flex items-center gap-3 rounded-xl border dash-border p-3 text-xs">
                <AlertCircle size={16} className="dash-accent shrink-0" />
                <span className="dash-text flex-1">{error}</span>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="dash-accent shrink-0 font-bold underline"
                >
                  Retry
                </button>
              </div>
            )}

            {hasAnime ? (
              <>
                {trending.length > 0 && (
                  <FeaturedHero animeList={trending} />
                )}

                <AnimeSection
                  title="Trending Anime"
                  subtitle="The anime everyone is talking about"
                  icon={TrendingUp}
                  animeList={trending}
                />

                <AnimeSection
                  title="Popular Anime"
                  subtitle="Fan favourites worth checking out"
                  icon={Flame}
                  animeList={popular}
                />

                <AnimeSection
                  title="Top Rated Anime"
                  subtitle="Highly rated stories from the community"
                  icon={Award}
                  animeList={topRated}
                />

                <section
                  className="relative overflow-hidden rounded-2xl border dash-border p-6 sm:p-9"
                  style={{
                    background: 'linear-gradient(115deg, var(--dash-accent-soft), var(--dash-surface) 70%)',
                  }}
                >
                  <div className="relative z-10 max-w-2xl">
                    <div className="dash-accent flex items-center gap-2 text-[10px] font-bold tracking-[.18em] sm:text-xs">
                      <Compass size={14} />
                      YOUR NEXT ADVENTURE
                    </div>

                    <h2 className="dash-text mt-3 text-xl font-black tracking-tight sm:text-2xl">
                      There's always something new to watch.
                    </h2>

                    <p className="dash-muted mt-3 max-w-lg text-xs leading-6 sm:text-sm">
                      Search thousands of anime, explore their franchises and build your personal watchlist.
                    </p>

                    <NavLink
                      to="/explore"
                      className="dash-button mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-5 py-3 text-xs font-bold"
                    >
                      Discover Anime
                      <ArrowRight size={15} />
                    </NavLink>
                  </div>
                </section>
              </>
            ) : (
              <DashboardEmpty onRetry={handleRetry} />
            )}
          </>
        )}
      </main>
    </>
  )
}

export default Dashboard
