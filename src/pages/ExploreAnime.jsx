
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  Star,
  Tv,
  Loader2,
  Check,
  X,
  Flame,
  Sparkles,
  TrendingUp,
  Plus,
  FolderOpen,
  ArrowRight,
  CalendarDays,
  Layers3,
} from 'lucide-react'

import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

const ANILIST_API = 'https://graphql.anilist.co'

const ANIME_FIELDS = `
  id
  title {
    romaji
    english
  }
  coverImage {
    large
  }
  episodes
  averageScore
  genres
  seasonYear
  format
  description(asHtml: false)
  bannerImage
  status
  season
  studios(isMain: true) {
    nodes {
      name
    }
  }
`

const SEARCH_QUERY = `
  query ($search: String) {
    Page(page: 1, perPage: 18) {
      media(search: $search, type: ANIME, sort: SEARCH_MATCH, isAdult: false) {
        ${ANIME_FIELDS}
      }
    }
  }
`

const RECOMMENDATIONS_QUERY = `
  query {
    trending: Page(page: 1, perPage: 12) {
      media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
        ${ANIME_FIELDS}
      }
    }

    popular: Page(page: 1, perPage: 12) {
      media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
        ${ANIME_FIELDS}
      }
    }

    topRated: Page(page: 1, perPage: 12) {
      media(type: ANIME, sort: SCORE_DESC, averageScore_greater: 75, isAdult: false) {
        ${ANIME_FIELDS}
      }
    }
  }
`

function getTitle(anime) {
  return anime.title?.english || anime.title?.romaji || 'Unknown Anime'
}

async function fetchAniList(query, variables = {}) {
  const response = await fetch(ANILIST_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ query, variables }),
  })

  const result = await response.json()

  if (!response.ok || result.errors) {
    throw new Error(
      result.errors?.[0]?.message || 'Unable to load anime.',
    )
  }

  return result.data
}

function AnimeCard({
  anime,
  user,
  navigate,
  collectionAnime,
  watchlistAnime,
  onAddToFranchise,
  savingAnimeId,
}) {
  const inCollection = collectionAnime.includes(anime.id)
  const inWatchlist = watchlistAnime.includes(anime.id)
  const isSaving = savingAnimeId === anime.id

  return (
    <article className="explore-card group min-w-0 overflow-hidden rounded-xl">
      <button
        type="button"
        onClick={() => navigate(`/anime/${anime.id}`)}
        className="block w-full text-left"
        title={`View details for ${getTitle(anime)}`}
      >
        <div className="explore-poster relative aspect-3/4 overflow-hidden">
          {anime.coverImage?.large ? (
            <img
              src={anime.coverImage.large}
              alt={getTitle(anime)}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Tv size={30} className="explore-muted" />
            </div>
          )}

          <div className="absolute inset-0 bg-linear-to-t from-black/85 via-transparent to-transparent" />

          <span className="absolute bottom-2 left-2 rounded-md bg-black/65 px-2 py-1 text-[9px] font-semibold text-white">
            {anime.format || 'Anime'}
          </span>

          {anime.averageScore && (
            <span className="absolute right-2 top-2 flex items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-[10px] font-bold text-yellow-400">
              <Star size={11} fill="currentColor" />
              {(anime.averageScore / 10).toFixed(1)}
            </span>
          )}
        </div>

        <div className="space-y-2 p-3">
          <h3 className="explore-card-title line-clamp-2 min-h-10 text-xs font-bold leading-5 sm:text-sm">
            {getTitle(anime)}
          </h3>

          <div className="explore-muted flex items-center justify-between gap-1 text-[10px]">
            <span className="flex items-center gap-1">
              <Tv size={11} />
              {anime.episodes ?? '?'} eps
            </span>

            <span className="flex items-center gap-1">
              <CalendarDays size={11} />
              {anime.seasonYear || 'Unknown'}
            </span>
          </div>
        </div>
      </button>

      <div className="px-2 pb-3 sm:px-3">
        <button
          type="button"
          onClick={() => onAddToFranchise(anime)}
          disabled={!user || isSaving || inCollection || inWatchlist}
          className={`explore-add-button flex w-full items-center justify-center gap-2 rounded-lg px-2 py-3 text-[10px] font-bold transition sm:text-xs ${
            inWatchlist || inCollection
              ? 'explore-saved'
              : 'explore-primary'
          }`}
        >
          {isSaving ? (
            <Loader2 size={14} className="animate-spin" />
          ) : inWatchlist || inCollection ? (
            <Check size={14} />
          ) : (
            <Plus size={14} />
          )}

          {isSaving
            ? 'Adding...'
            : inWatchlist
              ? 'Already in Watchlist'
              : inCollection
                ? 'Already in Collection'
                : 'Add to Franchise'}
        </button>
      </div>
    </article>
  )
}

function AnimeCardSkeleton() {
  return (
    <div className="explore-card overflow-hidden rounded-xl">
      <div className="explore-skeleton aspect-3/4" />

      <div className="space-y-3 p-3">
        <div className="explore-skeleton h-4 w-4/5 rounded" />
        <div className="explore-skeleton h-3 w-2/3 rounded" />
        <div className="explore-skeleton h-10 w-full rounded-lg" />
      </div>
    </div>
  )
}

function ExplorePageSkeleton() {
  return (
    <div className="explore-page min-h-screen space-y-8 pb-10">
      <style>{`
        .explore-page {
          --ex-surface: #121520;
          --ex-raised: #191d29;
          --ex-border: rgba(255,255,255,.085);
          --ex-text: #f4f4f5;
          --ex-muted: #9296a5;
          --ex-skeleton: #242938;
          --ex-highlight: #343b4d;
          color: var(--ex-text);
        }

        html[data-theme="light"] .explore-page {
          --ex-surface: #ffffff;
          --ex-raised: #f4f5f8;
          --ex-border: rgba(15,23,42,.11);
          --ex-text: #171923;
          --ex-muted: #737987;
          --ex-skeleton: #e6e8ee;
          --ex-highlight: #f8f9fc;
        }

        html[data-theme="red"] .explore-page {
          --ex-surface: #211319;
          --ex-raised: #301922;
          --ex-border: rgba(255,255,255,.10);
          --ex-text: #fff1f2;
          --ex-muted: #c09da5;
          --ex-skeleton: #38202a;
          --ex-highlight: #57303b;
        }

        .explore-skeleton {
          position: relative;
          overflow: hidden;
          background: var(--ex-skeleton);
        }

        .explore-skeleton::after {
          content: "";
          position: absolute;
          inset: 0;
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent,
            var(--ex-highlight),
            transparent
          );
          animation: exploreShimmer 1.35s infinite;
        }

        @keyframes exploreShimmer {
          to { transform: translateX(100%); }
        }

        @media (prefers-reduced-motion: reduce) {
          .explore-skeleton::after {
            animation: none;
          }
        }
      `}</style>

      <section
        className="rounded-2xl border p-5 sm:p-7"
        style={{
          background: 'var(--ex-surface)',
          borderColor: 'var(--ex-border)',
        }}
      >
        <div className="explore-skeleton mb-5 h-9 w-9 rounded-xl" />
        <div className="explore-skeleton h-8 w-52 max-w-full rounded-lg" />
        <div className="explore-skeleton mt-3 h-3 w-full max-w-lg rounded" />
        <div className="explore-skeleton mt-2 h-3 w-3/4 max-w-md rounded" />

        <div className="mt-5 flex gap-2">
          <div className="explore-skeleton h-8 w-28 rounded-lg" />
          <div className="explore-skeleton h-8 w-28 rounded-lg" />
        </div>
      </section>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="explore-skeleton h-12 flex-1 rounded-xl" />
        <div className="explore-skeleton h-12 w-full rounded-xl sm:w-36" />
      </div>

      {['recommended', 'trending', 'top-rated'].map((section) => (
        <section key={section} className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="explore-skeleton h-9 w-9 rounded-xl" />
            <div className="space-y-2">
              <div className="explore-skeleton h-4 w-36 rounded" />
              <div className="explore-skeleton h-3 w-48 rounded" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <AnimeCardSkeleton key={`${section}-${index}`} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function AnimeSection({
  title,
  subtitle,
  icon: Icon,
  animeList,
  user,
  navigate,
  collectionAnime,
  watchlistAnime,
  onAddToFranchise,
  savingAnimeId,
}) {
  if (!animeList.length) return null

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="explore-section-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
            <Icon size={17} />
          </div>

          <div className="min-w-0">
            <h2 className="explore-heading text-base font-bold sm:text-lg">
              {title}
            </h2>
            <p className="explore-muted mt-1 text-[10px] sm:text-xs">
              {subtitle}
            </p>
          </div>
        </div>

        <span className="explore-count shrink-0 rounded-lg px-2.5 py-2 text-[10px] font-semibold">
          {animeList.length} titles
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {animeList.map((anime) => (
          <AnimeCard
            key={anime.id}
            anime={anime}
            user={user}
            navigate={navigate}
            collectionAnime={collectionAnime}
            watchlistAnime={watchlistAnime}
            onAddToFranchise={onAddToFranchise}
            savingAnimeId={savingAnimeId}
          />
        ))}
      </div>
    </section>
  )
}

function AddToFranchiseModal({
  anime,
  franchises,
  franchiseName,
  setFranchiseName,
  onClose,
  onAddExisting,
  onCreate,
  saving,
}) {
  const [mode, setMode] = useState('existing')

  if (!anime) return null

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="explore-modal my-auto w-full max-w-lg overflow-hidden rounded-2xl shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-3 border-b p-4 sm:p-5"
          style={{ borderColor: 'var(--ex-border)' }}
        >
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2 text-red-500">
              <FolderOpen size={17} />
              <span className="text-[10px] font-bold uppercase tracking-widest">
                Add to Watchlist
              </span>
            </div>

            <h2 className="explore-heading text-lg font-bold">
              Add to a Franchise
            </h2>

            <p className="explore-muted mt-1 text-xs">
              Choose an existing franchise or create a new one.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="explore-icon-button rounded-lg p-2"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div
          className="flex items-center gap-3 border-b p-4"
          style={{ borderColor: 'var(--ex-border)' }}
        >
          {anime.coverImage?.large ? (
            <img
              src={anime.coverImage.large}
              alt={getTitle(anime)}
              className="h-16 w-11 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <div className="explore-skeleton h-16 w-11 shrink-0 rounded-lg" />
          )}

          <div className="min-w-0">
            <p className="explore-heading line-clamp-2 text-sm font-bold">
              {getTitle(anime)}
            </p>
            <p className="explore-muted mt-1 text-[10px]">
              {anime.format || 'Anime'}
              {anime.seasonYear ? ` • ${anime.seasonYear}` : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 p-4 pb-0">
          <button
            type="button"
            onClick={() => setMode('existing')}
            className={`explore-mode-button rounded-lg px-3 py-3 text-xs font-bold ${
              mode === 'existing' ? 'active' : ''
            }`}
          >
            <FolderOpen size={15} className="mx-auto mb-1" />
            Existing Franchise
          </button>

          <button
            type="button"
            onClick={() => setMode('create')}
            className={`explore-mode-button rounded-lg px-3 py-3 text-xs font-bold ${
              mode === 'create' ? 'active' : ''
            }`}
          >
            <Plus size={15} className="mx-auto mb-1" />
            Create New
          </button>
        </div>

        {mode === 'existing' ? (
          <div className="max-h-72 space-y-2 overflow-y-auto p-4">
            {franchises.length > 0 ? (
              franchises.map((franchise) => (
                <button
                  key={franchise.id}
                  type="button"
                  disabled={saving}
                  onClick={() => onAddExisting(franchise)}
                  className="explore-franchise-option flex w-full items-center gap-3 rounded-xl border p-3 text-left transition disabled:opacity-50"
                >
                  <div className="explore-franchise-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                    <Layers3 size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="explore-heading truncate text-xs font-bold">
                      {franchise.name}
                    </p>
                    <p className="explore-muted mt-1 text-[10px]">
                      {franchise.count} saved{' '}
                      {franchise.count === 1 ? 'anime' : 'anime entries'}
                    </p>
                  </div>

                  {saving ? (
                    <Loader2 size={15} className="animate-spin text-red-500" />
                  ) : (
                    <ArrowRight size={16} className="explore-muted" />
                  )}
                </button>
              ))
            ) : (
              <div className="explore-empty rounded-xl p-6 text-center">
                <FolderOpen size={25} className="explore-muted mx-auto" />
                <p className="explore-heading mt-3 text-sm font-semibold">
                  No existing franchises
                </p>
                <p className="explore-muted mt-1 text-xs">
                  Create a new franchise to add this anime.
                </p>
                <button
                  type="button"
                  onClick={() => setMode('create')}
                  className="explore-primary mt-4 rounded-lg px-4 py-2.5 text-xs font-bold"
                >
                  Create New Franchise
                </button>
              </div>
            )}
          </div>
        ) : (
          <form
            className="space-y-4 p-4"
            onSubmit={(event) => {
              event.preventDefault()
              onCreate()
            }}
          >
            <div>
              <label className="explore-heading mb-2 block text-xs font-semibold">
                Franchise Name
              </label>

              <input
                autoFocus
                value={franchiseName}
                onChange={(event) => setFranchiseName(event.target.value)}
                placeholder="Enter franchise name..."
                className="explore-input w-full rounded-xl px-4 py-3 text-sm outline-none transition focus:border-red-500"
                maxLength={100}
                required
              />
            </div>

            <p className="explore-muted text-[11px] leading-5">
              This anime will be the first entry in your new franchise.
              You can add other seasons, movies, OVAs, and specials individually later.
            </p>

            <button
              type="submit"
              disabled={saving || !franchiseName.trim()}
              className="explore-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Plus size={15} />
              )}
              Create Franchise and Add Anime
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

function ExploreAnime() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [animeList, setAnimeList] = useState([])

  const [suggestions, setSuggestions] = useState([])
  const [suggestionsLoading, setSuggestionsLoading] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)

  const [trendingAnime, setTrendingAnime] = useState([])
  const [popularAnime, setPopularAnime] = useState([])
  const [topRatedAnime, setTopRatedAnime] = useState([])

  const [recommendationsLoading, setRecommendationsLoading] = useState(true)
  const [savedLoading, setSavedLoading] = useState(true)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)

  const [savingAnimeId, setSavingAnimeId] = useState(null)

  const [collectionAnime, setCollectionAnime] = useState([])
  const [watchlistAnime, setWatchlistAnime] = useState([])
  const [watchlistFranchises, setWatchlistFranchises] = useState([])

  const [message, setMessage] = useState('')

  const [selectedAnime, setSelectedAnime] = useState(null)
  const [franchiseName, setFranchiseName] = useState('')
  const [modalSaving, setModalSaving] = useState(false)

  const initialLoading = recommendationsLoading || savedLoading

  // Load recommendations.
  useEffect(() => {
    let active = true

    async function loadRecommendations() {
      try {
        const data = await fetchAniList(RECOMMENDATIONS_QUERY)

        if (!active) return

        setTrendingAnime(data.trending?.media || [])
        setPopularAnime(data.popular?.media || [])
        setTopRatedAnime(data.topRated?.media || [])
      } catch (err) {
        if (active) {
          console.error('Recommendation Error:', err)
          setError('Unable to load recommendations. Please try again.')
        }
      } finally {
        if (active) setRecommendationsLoading(false)
      }
    }

    loadRecommendations()

    return () => {
      active = false
    }
  }, [])

  // Load saved anime and existing Watchlist franchises.
  useEffect(() => {
    let active = true

    async function loadSavedAnime() {
      try {
        if (!user?.id) {
          setCollectionAnime([])
          setWatchlistAnime([])
          setWatchlistFranchises([])
          return
        }

        const { data, error: fetchError } = await supabase
          .from('anime')
          .select('anilist_id, is_watchlist, franchise_id, franchise_name')
          .eq('user_id', user.id)

        if (fetchError) throw fetchError
        if (!active) return

        const collectionIds = []
        const watchlistIds = []
        const franchiseMap = new Map()

        ;(data || []).forEach((item) => {
          const animeId = Number(item.anilist_id)

          if (item.is_watchlist) {
            watchlistIds.push(animeId)

            if (item.franchise_id || item.franchise_name) {
              const id = item.franchise_id || `manual-${animeId}`
              const name = item.franchise_name || 'Untitled Franchise'

              if (!franchiseMap.has(id)) {
                franchiseMap.set(id, {
                  id,
                  name,
                  count: 0,
                })
              }

              franchiseMap.get(id).count += 1
            }
          } else {
            collectionIds.push(animeId)
          }
        })

        setCollectionAnime(collectionIds)
        setWatchlistAnime(watchlistIds)
        setWatchlistFranchises(
          Array.from(franchiseMap.values()).sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        )
      } catch (err) {
        console.error('Saved Anime Lookup Error:', err)
        if (active) setError('Unable to load your saved anime status.')
      } finally {
        if (active) setSavedLoading(false)
      }
    }

    loadSavedAnime()

    return () => {
      active = false
    }
  }, [user?.id])

  // Autocomplete suggestions.
  useEffect(() => {
    const query = search.trim()

    if (!showSuggestions || query.length < 2) return

    const controller = new AbortController()

    const timer = setTimeout(async () => {
      setSuggestionsLoading(true)

      try {
        const response = await fetch(ANILIST_API, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            query: SEARCH_QUERY,
            variables: { search: query },
          }),
          signal: controller.signal,
        })

        const result = await response.json()

        if (!response.ok || result.errors) {
          throw new Error(
            result.errors?.[0]?.message || 'Unable to load suggestions.',
          )
        }

        setSuggestions(result.data.Page.media || [])
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Suggestion Error:', err)
          setSuggestions([])
        }
      } finally {
        if (!controller.signal.aborted) {
          setSuggestionsLoading(false)
        }
      }
    }, 350)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [search, showSuggestions])

  // Normalised franchise names used to prevent duplicate franchise creation.
  const existingFranchiseNames = useMemo(
    () =>
      new Set(
        watchlistFranchises.map((franchise) =>
          franchise.name.trim().toLowerCase(),
        ),
      ),
    [watchlistFranchises],
  )

  async function fetchSearchResults(query) {
    if (!query.trim()) {
      setAnimeList([])
      setSearched(false)
      setError('Please enter an anime name.')
      return
    }

    setLoading(true)
    setError('')
    setMessage('')
    setSearched(true)

    try {
      const data = await fetchAniList(SEARCH_QUERY, {
        search: query.trim(),
      })

      setAnimeList(data.Page.media || [])
    } catch (err) {
      console.error('Anime Search Error:', err)
      setError(err.message || 'Something went wrong.')
      setAnimeList([])
    } finally {
      setLoading(false)
    }
  }

  async function searchAnime(event) {
    event.preventDefault()
    setShowSuggestions(false)
    await fetchSearchResults(search)
  }

  async function selectSuggestion(anime) {
    const title = getTitle(anime)

    setSearch(title)
    setShowSuggestions(false)
    setSuggestions([])
    setSuggestionsLoading(false)

    await fetchSearchResults(title)
  }

  function handleSearchChange(event) {
    const value = event.target.value

    setSearch(value)
    setShowSuggestions(true)
    setError('')
    setSearched(false)

    if (value.trim().length < 2) {
      setSuggestions([])
      setSuggestionsLoading(false)
    }
  }

  function clearSearch() {
    setSearch('')
    setSuggestions([])
    setSuggestionsLoading(false)
    setShowSuggestions(false)
    setAnimeList([])
    setError('')
    setMessage('')
    setSearched(false)
  }

  function openAddToFranchise(anime) {
    if (!user) {
      setError('Please log in to add anime to your Watchlist.')
      return
    }

    if (collectionAnime.includes(anime.id)) {
      setMessage('This anime is already in My Collection.')
      return
    }

    if (watchlistAnime.includes(anime.id)) {
      setMessage('This anime is already in your Watchlist.')
      return
    }

    setSelectedAnime(anime)
    setFranchiseName('')
    setError('')
    setMessage('')
  }

  function closeFranchiseModal() {
    if (modalSaving) return
    setSelectedAnime(null)
    setFranchiseName('')
  }

  async function saveAnimeToFranchise(franchise) {
    if (!user || !selectedAnime || modalSaving) return

    const anime = selectedAnime

    if (
      collectionAnime.includes(anime.id) ||
      watchlistAnime.includes(anime.id)
    ) {
      setError('This anime is already saved.')
      setSelectedAnime(null)
      return
    }

    setModalSaving(true)
    setSavingAnimeId(anime.id)
    setError('')
    setMessage('')

    try {
      const row = {
        user_id: user.id,
        anilist_id: anime.id,
        title: getTitle(anime),
        image_url: anime.coverImage?.large || null,
        anime_type: anime.format || 'Unknown',
        total_episodes: anime.episodes || 0,
        episodes_watched: 0,
        status: 'Planning',
        rating: null,
        is_favourite: false,
        is_watchlist: true,
        franchise_id: franchise.id,
        franchise_name: franchise.name,
        relation_type: 'OTHER',
      }

      const { error: insertError } = await supabase
        .from('anime')
        .insert([row])

      if (insertError) throw insertError

      setWatchlistAnime((previous) =>
        Array.from(new Set([...previous, anime.id])),
      )

      setWatchlistFranchises((previous) => {
        const existing = previous.find((item) => item.id === franchise.id)

        if (existing) {
          return previous.map((item) =>
            item.id === franchise.id
              ? { ...item, count: item.count + 1 }
              : item,
          )
        }

        return [...previous, { ...franchise, count: 1 }].sort((a, b) =>
          a.name.localeCompare(b.name),
        )
      })

      setMessage(`${getTitle(anime)} added to ${franchise.name}.`)

      setSelectedAnime(null)
      setFranchiseName('')
    } catch (err) {
      console.error('Add to Franchise Error:', err)

      if (err.code === '23505') {
        setError('This anime is already saved in your account.')
      } else {
        setError(err.message || 'Unable to add anime to this franchise.')
      }
    } finally {
      setModalSaving(false)
      setSavingAnimeId(null)
    }
  }

  async function createNewFranchise() {
    const name = franchiseName.trim()

    if (!name || !selectedAnime || !user || modalSaving) return

    // Check whether a franchise with this name already exists.
    const matchingFranchise = existingFranchiseNames.has(
      name.toLowerCase(),
    )
      ? watchlistFranchises.find(
          (franchise) =>
            franchise.name.trim().toLowerCase() === name.toLowerCase(),
        )
      : null

    // Reuse an existing franchise instead of creating a duplicate.
    if (matchingFranchise) {
      await saveAnimeToFranchise(matchingFranchise)
      return
    }

    // Otherwise, create a new franchise.
    const franchise = {
      id: `manual-${selectedAnime.id}`,
      name,
    }

    await saveAnimeToFranchise(franchise)
  }

  function renderAnimeCard(anime) {
    return (
      <AnimeCard
        key={anime.id}
        anime={anime}
        user={user}
        navigate={navigate}
        collectionAnime={collectionAnime}
        watchlistAnime={watchlistAnime}
        onAddToFranchise={openAddToFranchise}
        savingAnimeId={savingAnimeId}
      />
    )
  }

  // Keep the entire page in skeleton mode until recommendations
  // AND the user's saved anime information have both loaded.
  if (initialLoading) {
    return <ExplorePageSkeleton />
  }

  return (
    <div
      className="explore-page min-h-screen space-y-9 pb-10"
      onClick={() => {
        if (showSuggestions) setShowSuggestions(false)
      }}
    >
      <style>{`
        .explore-page {
          --ex-surface: #121520;
          --ex-raised: #191d29;
          --ex-border: rgba(255,255,255,.085);
          --ex-text: #f4f4f5;
          --ex-muted: #9296a5;
          --ex-soft: #c2c5d0;
          --ex-input: #10131c;
          --ex-accent: #ef3340;
          --ex-accent-soft: rgba(229,9,20,.12);
          --ex-skeleton: #242938;
          --ex-highlight: #343b4d;
          color: var(--ex-text);
        }

        html[data-theme="light"] .explore-page {
          --ex-surface: #ffffff;
          --ex-raised: #f4f5f8;
          --ex-border: rgba(15,23,42,.11);
          --ex-text: #171923;
          --ex-muted: #737987;
          --ex-soft: #4b5260;
          --ex-input: #f8f9fb;
          --ex-accent: #d92332;
          --ex-accent-soft: rgba(217,35,50,.09);
          --ex-skeleton: #e6e8ee;
          --ex-highlight: #f8f9fc;
        }

        html[data-theme="red"] .explore-page {
          --ex-surface: #211319;
          --ex-raised: #301922;
          --ex-border: rgba(255,255,255,.10);
          --ex-text: #fff1f2;
          --ex-muted: #c09da5;
          --ex-soft: #e2c6cb;
          --ex-input: #24151b;
          --ex-accent: #ff4050;
          --ex-accent-soft: rgba(255,64,80,.13);
          --ex-skeleton: #38202a;
          --ex-highlight: #57303b;
        }

        .explore-page .explore-heading,
        .explore-page .explore-card-title {
          color: var(--ex-text);
        }

        .explore-page .explore-muted {
          color: var(--ex-muted);
        }

        .explore-page .explore-soft {
          color: var(--ex-soft);
        }

        .explore-page .explore-hero,
        .explore-page .explore-card,
        .explore-page .explore-empty,
        .explore-page .explore-modal {
          background: var(--ex-surface);
          border: 1px solid var(--ex-border);
        }

        .explore-page .explore-card {
          box-shadow: 0 5px 18px rgba(0,0,0,.035);
          transition: transform .22s ease, border-color .22s ease, box-shadow .22s ease;
        }

        .explore-page .explore-card:hover {
          transform: translateY(-3px);
          border-color: rgba(229,9,20,.35);
          box-shadow: 0 12px 28px rgba(0,0,0,.10);
        }

        .explore-page .explore-poster {
          background: var(--ex-raised);
        }

        .explore-page .explore-section-icon,
        .explore-page .explore-franchise-icon {
          color: var(--ex-accent);
          background: var(--ex-accent-soft);
          border: 1px solid var(--ex-border);
        }

        .explore-page .explore-count {
          color: var(--ex-muted);
          background: var(--ex-raised);
          border: 1px solid var(--ex-border);
        }

        .explore-page .explore-primary {
          color: white;
          background: linear-gradient(110deg,#e50914,#a5000a);
          border: 1px solid transparent;
        }

        .explore-page .explore-primary:hover {
          filter: brightness(1.1);
        }

        .explore-page .explore-saved {
          color: #16a34a;
          background: rgba(22,163,74,.09);
          border: 1px solid rgba(22,163,74,.2);
        }

        .explore-page .explore-input {
          color: var(--ex-text);
          background: var(--ex-input);
          border: 1px solid var(--ex-border);
        }

        .explore-page .explore-input::placeholder {
          color: var(--ex-muted);
        }

        .explore-page .explore-icon-button {
          color: var(--ex-muted);
          background: var(--ex-raised);
        }

        .explore-page .explore-icon-button:hover {
          color: var(--ex-text);
        }

        .explore-page .explore-mode-button {
          color: var(--ex-muted);
          background: var(--ex-raised);
          border: 1px solid var(--ex-border);
        }

        .explore-page .explore-mode-button.active {
          color: var(--ex-accent);
          background: var(--ex-accent-soft);
          border-color: rgba(229,9,20,.35);
        }

        .explore-page .explore-franchise-option {
          background: var(--ex-raised);
          border-color: var(--ex-border);
        }

        .explore-page .explore-franchise-option:hover {
          border-color: rgba(229,9,20,.4);
          background: var(--ex-accent-soft);
        }

        .explore-page .explore-search {
          background: var(--ex-input);
          border: 1px solid var(--ex-border);
        }

        .explore-page .explore-search input {
          color: var(--ex-text);
        }

        .explore-page .explore-search input::placeholder {
          color: var(--ex-muted);
          opacity: .7;
        }

        .explore-page .explore-suggestion-panel {
          color: var(--ex-text);
          background: var(--ex-surface);
          border: 1px solid var(--ex-border);
          box-shadow: 0 18px 45px rgba(0,0,0,.18);
        }

        .explore-page .explore-suggestion:hover {
          background: var(--ex-accent-soft);
        }

        .explore-page .explore-skeleton {
          position: relative;
          overflow: hidden;
          background: var(--ex-skeleton);
        }

        .explore-page .explore-skeleton::after {
          content: "";
          position: absolute;
          inset: 0;
          transform: translateX(-100%);
          background: linear-gradient(90deg,transparent,var(--ex-highlight),transparent);
          animation: exploreShimmer 1.35s infinite;
        }

        @keyframes exploreShimmer {
          to { transform: translateX(100%); }
        }

        @media (prefers-reduced-motion: reduce) {
          .explore-page .explore-skeleton::after {
            animation: none;
          }

          .explore-page .explore-card {
            transition: none;
          }
        }

        @media (max-width: 420px) {
          .explore-page .explore-card-title {
            font-size: 11px;
          }
        }
      `}</style>

      {/* Page heading */}
      <section className="explore-hero relative isolate overflow-hidden rounded-2xl p-5 shadow-sm sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full bg-red-600/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 -z-10 h-52 w-52 rounded-full bg-red-900/10 blur-3xl" />

        <div className="relative">
          <div className="mb-3 flex items-center gap-2 text-red-500">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
              <Sparkles size={17} />
            </div>

            <span className="text-[10px] font-bold uppercase tracking-[0.2em]">
              Discover
            </span>
          </div>

          <h1 className="explore-heading text-2xl font-black tracking-tight sm:text-3xl">
            Explore Anime
          </h1>

          <p className="explore-muted mt-2 max-w-xl text-xs leading-6 sm:text-sm">
            Discover new anime and organise your favourites into your
            personal Watchlist franchises.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <span className="flex items-center gap-2 rounded-lg border border-red-500/15 bg-red-500/5 px-3 py-2 text-[10px] font-medium text-red-500">
              <Flame size={13} />
              Trending anime
            </span>

            <span
              className="explore-soft flex items-center gap-2 rounded-lg border px-3 py-2 text-[10px] font-medium"
              style={{
                borderColor: 'var(--ex-border)',
                background: 'var(--ex-raised)',
              }}
            >
              <Star size={13} />
              Top rated titles
            </span>
          </div>
        </div>
      </section>

      {/* Search */}
      <form
        onSubmit={searchAnime}
        onClick={(event) => event.stopPropagation()}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <div className="relative min-w-0 flex-1">
          <div className="explore-search flex items-center gap-3 rounded-xl px-4 transition focus-within:border-red-500/50 focus-within:ring-2 focus-within:ring-red-500/10">
            <Search className="explore-muted shrink-0" size={18} />

            <input
              type="text"
              value={search}
              onChange={handleSearchChange}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setShowSuggestions(false)
              }}
              placeholder="Search Naruto, One Piece, Demon Slayer..."
              autoComplete="off"
              className="w-full bg-transparent py-3.5 text-xs outline-none sm:text-sm"
            />

            {search && (
              <button
                type="button"
                onClick={clearSearch}
                className="explore-muted rounded-full p-1 transition hover:bg-black/5"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {showSuggestions && search.trim().length >= 2 && (
            <div className="explore-suggestion-panel absolute left-0 right-0 top-full z-50 mt-2 max-h-105 overflow-y-auto rounded-xl p-2">
              {suggestionsLoading ? (
                <div className="explore-muted flex items-center justify-center gap-3 p-5 text-xs">
                  <Loader2 size={18} className="animate-spin text-red-500" />
                  Finding anime...
                </div>
              ) : suggestions.length > 0 ? (
                <>
                  <p className="explore-muted px-3 py-2 text-[10px] font-bold uppercase tracking-wider">
                    Suggestions
                  </p>

                  {suggestions.slice(0, 8).map((anime) => (
                    <button
                      key={anime.id}
                      type="button"
                      onClick={() => selectSuggestion(anime)}
                      className="explore-suggestion flex w-full items-center gap-3 rounded-lg p-2 text-left transition"
                    >
                      {anime.coverImage?.large ? (
                        <img
                          src={anime.coverImage.large}
                          alt={getTitle(anime)}
                          className="h-14 w-10 shrink-0 rounded-md object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div
                          className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md"
                          style={{ background: 'var(--ex-raised)' }}
                        >
                          <Tv size={16} className="explore-muted" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <h3 className="explore-heading truncate text-xs font-bold">
                          {getTitle(anime)}
                        </h3>

                        <p className="explore-muted mt-1 text-[10px]">
                          {anime.format || 'Anime'}
                          {anime.seasonYear ? ` • ${anime.seasonYear}` : ''}
                        </p>

                        <div className="explore-muted mt-1 flex items-center gap-3 text-[10px]">
                          <span className="flex items-center gap-1">
                            <Tv size={11} />
                            {anime.episodes ?? '?'} Episodes
                          </span>

                          <span className="flex items-center gap-1 text-yellow-500">
                            <Star size={11} />
                            {anime.averageScore
                              ? `${(anime.averageScore / 10).toFixed(1)}/10`
                              : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </>
              ) : (
                <div className="explore-muted p-5 text-center text-xs">
                  No suggestions found. Try another name.
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="explore-primary flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-xs font-bold shadow-lg shadow-red-950/15 transition hover:brightness-110 disabled:opacity-50 sm:text-sm"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Search size={16} />
          )}
          Search Anime
        </button>
      </form>

      {/* Messages */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-500">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError('')}
            className="shrink-0 font-bold hover:text-red-400"
          >
            Dismiss
          </button>
        </div>
      )}

      {message && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-500/20 bg-green-500/8 p-3 text-xs text-green-600 dark:text-green-400">
          <span className="flex items-center gap-2">
            <Check size={14} />
            {message}
          </span>

          <button
            type="button"
            onClick={() => navigate('/watchlist')}
            className="flex items-center gap-1 font-bold text-green-600 hover:text-green-500"
          >
            View Watchlist
            <ArrowRight size={13} />
          </button>
        </div>
      )}

      {/* Search results */}
      {searched ? (
        <section className="space-y-4">
          {loading ? (
            <>
              <div className="space-y-2">
                <div className="explore-skeleton h-5 w-36 rounded" />
                <div className="explore-skeleton h-3 w-48 rounded" />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {Array.from({ length: 6 }).map((_, index) => (
                  <AnimeCardSkeleton key={index} />
                ))}
              </div>
            </>
          ) : animeList.length > 0 ? (
            <>
              <div>
                <h2 className="explore-heading text-base font-bold sm:text-lg">
                  Search Results
                </h2>

                <p className="explore-muted mt-1 text-[10px] sm:text-xs">
                  Found {animeList.length} anime results.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-5 xl:grid-cols-5 2xl:grid-cols-6">
                {animeList.map(renderAnimeCard)}
              </div>
            </>
          ) : (
            !error && (
              <div className="explore-empty rounded-2xl p-10 text-center">
                <Search size={28} className="explore-muted mx-auto" />

                <p className="explore-heading mt-3 text-sm font-semibold">
                  No anime found
                </p>

                <p className="explore-muted mt-1 text-xs">
                  Try searching with another name.
                </p>
              </div>
            )
          )}

          <button
            type="button"
            onClick={clearSearch}
            className="text-xs font-bold text-red-500 transition hover:text-red-400"
          >
            ← Back to recommendations
          </button>
        </section>
      ) : (
        <>
          <AnimeSection
            title="Recommended Anime"
            subtitle="Popular titles to help you discover something new"
            icon={Sparkles}
            animeList={popularAnime.slice(0, 6)}
            user={user}
            navigate={navigate}
            collectionAnime={collectionAnime}
            watchlistAnime={watchlistAnime}
            onAddToFranchise={openAddToFranchise}
            savingAnimeId={savingAnimeId}
          />

          <AnimeSection
            title="Trending Now"
            subtitle="Anime getting attention from fans right now"
            icon={Flame}
            animeList={trendingAnime}
            user={user}
            navigate={navigate}
            collectionAnime={collectionAnime}
            watchlistAnime={watchlistAnime}
            onAddToFranchise={openAddToFranchise}
            savingAnimeId={savingAnimeId}
          />

          <AnimeSection
            title="Top Rated Anime"
            subtitle="Highly rated anime worth watching"
            icon={TrendingUp}
            animeList={topRatedAnime}
            user={user}
            navigate={navigate}
            collectionAnime={collectionAnime}
            watchlistAnime={watchlistAnime}
            onAddToFranchise={openAddToFranchise}
            savingAnimeId={savingAnimeId}
          />

          {!trendingAnime.length &&
            !popularAnime.length &&
            !topRatedAnime.length && (
              <div className="explore-empty rounded-2xl p-8 text-center">
                <p className="explore-muted text-xs">
                  Recommendations are temporarily unavailable.
                </p>

                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="explore-primary mt-4 rounded-lg px-4 py-2.5 text-xs font-bold"
                >
                  Try Again
                </button>
              </div>
            )}
        </>
      )}

      <AddToFranchiseModal
        anime={selectedAnime}
        franchises={watchlistFranchises}
        franchiseName={franchiseName}
        setFranchiseName={setFranchiseName}
        onClose={closeFranchiseModal}
        onAddExisting={saveAnimeToFranchise}
        onCreate={createNewFranchise}
        saving={modalSaving}
      />
    </div>
  )
}

export default ExploreAnime
