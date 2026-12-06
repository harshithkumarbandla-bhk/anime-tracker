
import { useEffect, useState } from 'react'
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
  Layers3,
  ArrowRight,
  Bookmark,
  Play,
  Library,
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

const FRANCHISE_QUERY = `
  query ($id: Int) {
    Media(id: $id, type: ANIME) {
      id
      title {
        romaji
        english
      }
      coverImage {
        large
      }
      episodes
      format
      relations {
        edges {
          relationType(version: 2)
          node {
            id
            type
            title {
              romaji
              english
            }
            coverImage {
              large
            }
            episodes
            format
          }
        }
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

// Discover related seasons, movies, OVAs and specials.
async function fetchFranchiseEntries(selectedAnime) {
  const entries = new Map()
  const visited = new Set()

  const initialEntry = {
    id: selectedAnime.id,
    title: getTitle(selectedAnime),
    image_url: selectedAnime.coverImage?.large || null,
    total_episodes: selectedAnime.episodes || 0,
    anime_type: selectedAnime.format || 'Unknown',
    relation_type: 'MAIN',
  }

  entries.set(selectedAnime.id, initialEntry)

  const queue = [{ id: selectedAnime.id, depth: 0 }]

  while (queue.length > 0 && entries.size < 40) {
    const current = queue.shift()

    if (visited.has(current.id) || current.depth >= 3) {
      continue
    }

    visited.add(current.id)

    const data = await fetchAniList(FRANCHISE_QUERY, {
      id: current.id,
    })

    const media = data.Media

    if (!media?.relations?.edges) continue

    for (const edge of media.relations.edges) {
      const node = edge.node

      if (
        node?.type !== 'ANIME' ||
        !node.id ||
        entries.has(node.id) ||
        entries.size >= 40
      ) {
        continue
      }

      entries.set(node.id, {
        id: node.id,
        title: getTitle(node),
        image_url: node.coverImage?.large || null,
        total_episodes: node.episodes || 0,
        anime_type: node.format || 'Unknown',
        relation_type: edge.relationType || 'OTHER',
      })

      queue.push({
        id: node.id,
        depth: current.depth + 1,
      })
    }
  }

  const franchiseEntries = Array.from(entries.values()).sort(
    (a, b) => a.id - b.id,
  )

  const root = franchiseEntries[0]

  franchiseEntries.forEach((entry) => {
    if (entry.id === root.id) {
      entry.relation_type = 'MAIN'
    }
  })

  return {
    entries: franchiseEntries,
    franchiseId: `anilist-${root.id}`,
    franchiseName: root.title,
  }
}

function AnimeCard({
  anime,
  user,
  navigate,
  collectionAnime,
  watchlistAnime,
  savingAnimeId,
  savingAction,
  addToWatchlist,
  moveToCollection,
}) {
  const inCollection = collectionAnime.includes(anime.id)
  const inWatchlist = watchlistAnime.includes(anime.id)
  const isSaving = savingAnimeId === anime.id

  const buttonClass =
    'flex min-w-0 items-center justify-center gap-1 rounded-lg px-1.5 py-2.5 text-[9px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50 sm:gap-1.5 sm:px-2 sm:text-[10px]'

  return (
    <div className="group min-w-0 overflow-hidden rounded-xl border border-white/8 bg-[#0d0f17] transition duration-300 hover:-translate-y-1 hover:border-red-500/35 hover:shadow-xl hover:shadow-red-950/20">
      <button
        type="button"
        onClick={() => navigate(`/anime/${anime.id}`)}
        className="block w-full text-left"
        title={`View details for ${getTitle(anime)}`}
      >
        <div className="relative aspect-3/4 overflow-hidden bg-[#191c27]">
          {anime.coverImage?.large ? (
            <img
              src={anime.coverImage.large}
              alt={getTitle(anime)}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-gray-500">
              <Tv size={32} />
            </div>
          )}

          <div className="absolute inset-0 bg-linear-to-t from-black/90 via-transparent to-transparent" />

          <span className="absolute bottom-2 left-2 rounded-md border border-white/10 bg-black/65 px-2 py-1 text-[9px] font-semibold text-white">
            {anime.format || 'Anime'}
          </span>

          {anime.averageScore && (
            <span className="absolute right-2 top-2 flex items-center gap-1 rounded-md border border-white/10 bg-black/75 px-2 py-1 text-[10px] font-bold text-yellow-400">
              <Star size={11} fill="currentColor" />
              {(anime.averageScore / 10).toFixed(1)}
            </span>
          )}
        </div>

        <div className="space-y-2 p-3">
          <h3 className="line-clamp-2 min-h-10 text-xs font-bold leading-5 text-white transition group-hover:text-red-400 sm:text-sm">
            {getTitle(anime)}
          </h3>

          <div className="flex items-center justify-between gap-1 text-[10px] text-gray-500">
            <span className="flex items-center gap-1">
              <Tv size={11} />
              {anime.episodes ?? '?'} eps
            </span>

            <span>{anime.seasonYear || 'Unknown year'}</span>
          </div>
        </div>
      </button>

      <div className="space-y-2 px-2 pb-3 sm:px-3">
        <button
          type="button"
          onClick={() => addToWatchlist(anime)}
          disabled={
            !user ||
            isSaving ||
            inWatchlist ||
            inCollection
          }
          title={
            !user
              ? 'Log in to add anime'
              : inCollection
                ? 'This anime is already in your collection'
                : ''
          }
          className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-2.5 text-[10px] font-bold transition sm:text-xs ${
            inWatchlist
              ? 'border border-green-500/20 bg-green-500/10 text-green-400'
              : 'border border-white/10 bg-white/5 text-gray-300 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50'
          }`}
        >
          {isSaving && savingAction === 'watchlist' ? (
            <Loader2 size={13} className="animate-spin" />
          ) : inWatchlist ? (
            <Check size={13} />
          ) : (
            <Bookmark size={13} />
          )}

          {isSaving && savingAction === 'watchlist'
            ? 'Adding Franchise...'
            : inWatchlist
              ? 'In Watchlist'
              : inCollection
                ? 'In Collection'
                : 'Add to Watchlist'}
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => moveToCollection(anime, 'Watching')}
            disabled={!user || isSaving}
            className={`${buttonClass} ${
              inCollection
                ? 'border border-blue-500/20 bg-blue-500/10 text-blue-300'
                : 'bg-linear-to-r from-[#e50914] to-[#a5000a] text-white hover:brightness-110'
            }`}
          >
            {isSaving && savingAction === 'watching' ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Play size={12} />
            )}
            Watching
          </button>

          <button
            type="button"
            onClick={() => moveToCollection(anime, 'Planning')}
            disabled={!user || isSaving}
            className={`${buttonClass} ${
              inCollection
                ? 'border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
                : 'border border-white/10 bg-white/5 text-gray-300 hover:border-red-500/30 hover:text-red-400'
            }`}
          >
            {isSaving && savingAction === 'collection' ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Library size={12} />
            )}
            Collection
          </button>
        </div>
      </div>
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
  savingAnimeId,
  savingAction,
  addToWatchlist,
  moveToCollection,
}) {
  if (!animeList.length) return null

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 text-red-400">
              <Icon size={16} />
            </div>

            <h2 className="text-base font-bold text-white sm:text-lg">
              {title}
            </h2>
          </div>

          <p className="mt-2 text-[10px] text-gray-500 sm:text-xs">
            {subtitle}
          </p>
        </div>

        <span className="shrink-0 rounded-lg border border-white/8 bg-[#0d0f17] px-2.5 py-2 text-[10px] text-gray-400">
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
            savingAnimeId={savingAnimeId}
            savingAction={savingAction}
            addToWatchlist={addToWatchlist}
            moveToCollection={moveToCollection}
          />
        ))}
      </div>
    </section>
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
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)

  const [savingAnimeId, setSavingAnimeId] = useState(null)
  const [savingAction, setSavingAction] = useState(null)

  const [collectionAnime, setCollectionAnime] = useState([])
  const [watchlistAnime, setWatchlistAnime] = useState([])

  const [message, setMessage] = useState('')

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

        setError('')
      } catch (err) {
        if (active) {
          console.error('Recommendation Error:', err)
          setError('Unable to load recommendations. Please try again.')
        }
      } finally {
        if (active) {
          setRecommendationsLoading(false)
        }
      }
    }

    loadRecommendations()

    return () => {
      active = false
    }
  }, [])

  // Load the user's Watchlist and Collection separately.
  useEffect(() => {
    let active = true

    async function loadSavedAnime() {
      if (!user?.id) {
        setCollectionAnime([])
        setWatchlistAnime([])
        return
      }

      const { data, error: fetchError } = await supabase
        .from('anime')
        .select('anilist_id, is_watchlist')
        .eq('user_id', user.id)

      if (!active) return

      if (fetchError) {
        console.error('Saved Anime Lookup Error:', fetchError)
        return
      }

      const collectionIds = []
      const watchlistIds = []

      ;(data || []).forEach((item) => {
        const id = Number(item.anilist_id)

        if (item.is_watchlist) {
          watchlistIds.push(id)
        } else {
          collectionIds.push(id)
        }
      })

      setCollectionAnime(collectionIds)
      setWatchlistAnime(watchlistIds)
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

  // Search anime.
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

  // Add the entire discovered franchise to Watchlist only.
  async function addToWatchlist(anime) {
    if (!user) {
      setError('Please log in to add anime.')
      return
    }

    if (
      collectionAnime.includes(anime.id) ||
      watchlistAnime.includes(anime.id)
    ) {
      setMessage(
        collectionAnime.includes(anime.id)
          ? 'This anime is already in My Collection.'
          : 'This anime is already in your Watchlist.',
      )
      return
    }

    setSavingAnimeId(anime.id)
    setSavingAction('watchlist')
    setError('')
    setMessage('')

    try {
      const franchise = await fetchFranchiseEntries(anime)

      const entries = franchise.entries
      const anilistIds = entries.map((entry) => entry.id)

      const { data: existingAnime, error: lookupError } = await supabase
        .from('anime')
        .select('id, anilist_id, is_watchlist')
        .eq('user_id', user.id)
        .in('anilist_id', anilistIds)

      if (lookupError) throw lookupError

      const existingMap = new Map(
        (existingAnime || []).map((item) => [
          Number(item.anilist_id),
          item,
        ]),
      )

      const newEntries = entries.filter(
        (entry) => !existingMap.has(entry.id),
      )

      const existingWatchlistEntries = entries.filter((entry) => {
        const existing = existingMap.get(entry.id)
        return existing?.is_watchlist === true
      })

      // Update franchise details for entries already in Watchlist.
      for (const entry of existingWatchlistEntries) {
        const existing = existingMap.get(entry.id)

        const { error: updateError } = await supabase
          .from('anime')
          .update({
            franchise_id: franchise.franchiseId,
            franchise_name: franchise.franchiseName,
            relation_type: entry.relation_type,
          })
          .eq('id', existing.id)
          .eq('user_id', user.id)

        if (updateError) throw updateError
      }

      // Insert only entries that do not already exist.
      if (newEntries.length > 0) {
        const rows = newEntries.map((entry) => ({
          user_id: user.id,
          anilist_id: entry.id,
          title: entry.title,
          image_url: entry.image_url,
          anime_type: entry.anime_type,
          total_episodes: entry.total_episodes,
          episodes_watched: 0,
          status: 'Planning',
          rating: null,
          is_favourite: false,
          is_watchlist: true,
          franchise_id: franchise.franchiseId,
          franchise_name: franchise.franchiseName,
          relation_type: entry.relation_type,
        }))

        const { error: insertError } = await supabase
          .from('anime')
          .insert(rows)

        if (insertError) throw insertError
      }

      const addedWatchlistIds = [
        ...existingWatchlistEntries.map((entry) => entry.id),
        ...newEntries.map((entry) => entry.id),
      ]

      setWatchlistAnime((previous) =>
        Array.from(new Set([...previous, ...addedWatchlistIds])),
      )

      // Existing Collection entries remain in Collection.
      const existingCollectionIds = entries
        .filter((entry) => {
          const existing = existingMap.get(entry.id)
          return existing && existing.is_watchlist === false
        })
        .map((entry) => entry.id)

      if (existingCollectionIds.length > 0) {
        setCollectionAnime((previous) =>
          Array.from(new Set([...previous, ...existingCollectionIds])),
        )
      }

      setMessage(
        `${franchise.franchiseName}: ${addedWatchlistIds.length} titles added to Watchlist. Your Collection was not changed.`,
      )
    } catch (err) {
      console.error('Add to Watchlist Error:', err)

      if (err.code === '23505') {
        setError(
          'Some franchise titles already exist. Refresh the page and check your Watchlist.',
        )
      } else {
        setError(err.message || 'Unable to add franchise to Watchlist.')
      }
    } finally {
      setSavingAnimeId(null)
      setSavingAction(null)
    }
  }

  // Move only the selected anime into My Collection.
  async function moveToCollection(anime, status) {
    if (!user) {
      setError('Please log in to add anime.')
      return
    }

    setSavingAnimeId(anime.id)
    setSavingAction(status === 'Watching' ? 'watching' : 'collection')
    setError('')
    setMessage('')

    try {
      const { data: existing, error: lookupError } = await supabase
        .from('anime')
        .select('id, is_watchlist')
        .eq('user_id', user.id)
        .eq('anilist_id', anime.id)
        .maybeSingle()

      if (lookupError) throw lookupError

      if (existing) {
        // Convert only this selected entry from Watchlist to Collection.
        const { error: updateError } = await supabase
          .from('anime')
          .update({
            is_watchlist: false,
            status,
          })
          .eq('id', existing.id)
          .eq('user_id', user.id)

        if (updateError) throw updateError
      } else {
        // Insert only the selected anime. No franchise discovery here.
        const row = {
          user_id: user.id,
          anilist_id: anime.id,
          title: getTitle(anime),
          image_url: anime.coverImage?.large || null,
          anime_type: anime.format || 'Unknown',
          total_episodes: anime.episodes || 0,
          episodes_watched: 0,
          status,
          rating: null,
          is_favourite: false,
          is_watchlist: false,
          franchise_id: null,
          franchise_name: null,
          relation_type: 'MAIN',
        }

        const { error: insertError } = await supabase
          .from('anime')
          .insert([row])

        if (insertError) throw insertError
      }

      setCollectionAnime((previous) =>
        Array.from(new Set([...previous, anime.id])),
      )

      setWatchlistAnime((previous) =>
        previous.filter((id) => id !== anime.id),
      )

      setMessage(
        `${getTitle(anime)} moved to My Collection as ${status === 'Watching' ? 'Currently Watching' : 'Planning'}.`,
      )
    } catch (err) {
      console.error('Move to Collection Error:', err)

      if (err.code === '23505') {
        setError(
          'This anime already exists. Refresh the page and try again.',
        )
      } else {
        setError(err.message || 'Unable to move anime to Collection.')
      }
    } finally {
      setSavingAnimeId(null)
      setSavingAction(null)
    }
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
        savingAnimeId={savingAnimeId}
        savingAction={savingAction}
        addToWatchlist={addToWatchlist}
        moveToCollection={moveToCollection}
      />
    )
  }

  return (
    <div
      className="space-y-8 pb-10"
      onClick={() => {
        if (showSuggestions) setShowSuggestions(false)
      }}
    >
      {/* Page Heading */}
      <section className="relative isolate overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f17] p-5 shadow-2xl shadow-black/20 sm:p-7">
        <div className="absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full bg-red-600/10 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 -z-10 h-52 w-52 rounded-full bg-red-900/10 blur-3xl" />

        <div className="relative">
          <div className="mb-3 flex items-center gap-2 text-red-400">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10">
              <Sparkles size={16} />
            </div>

            <span className="text-[10px] font-bold uppercase tracking-[0.2em]">
              Discover
            </span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Explore Anime
          </h1>

          <p className="mt-2 max-w-lg text-xs leading-6 text-gray-400 sm:text-sm">
            Discover your next favourite anime. Add entire franchises to
            Watchlist, or move individual anime into My Collection.
          </p>

          <div className="mt-5 flex flex-wrap gap-3 text-[10px] text-gray-400">
            <span className="flex items-center gap-1.5 rounded-lg border border-white/8 bg-black/20 px-3 py-2">
              <Flame size={13} className="text-red-400" />
              Trending titles
            </span>

            <span className="flex items-center gap-1.5 rounded-lg border border-white/8 bg-black/20 px-3 py-2">
              <Layers3 size={13} className="text-red-400" />
              Franchise Watchlist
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
        <div className="relative flex-1">
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d0f17] px-4 transition focus-within:border-red-500/50 focus-within:shadow-lg focus-within:shadow-red-950/10">
            <Search className="shrink-0 text-gray-500" size={18} />

            <input
              type="text"
              value={search}
              onChange={handleSearchChange}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setShowSuggestions(false)
                }
              }}
              placeholder="Search Naruto, One Piece, Demon Slayer..."
              autoComplete="off"
              className="w-full bg-transparent py-3.5 text-xs text-white outline-none placeholder:text-gray-600 sm:text-sm"
            />

            {search && (
              <button
                type="button"
                onClick={clearSearch}
                className="rounded-full p-1 text-gray-500 transition hover:bg-white/10 hover:text-white"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Suggestions */}
          {showSuggestions && search.trim().length >= 2 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-105 overflow-y-auto rounded-xl border border-white/10 bg-[#11131b] shadow-2xl">
              {suggestionsLoading ? (
                <div className="flex items-center justify-center gap-3 p-5 text-xs text-gray-400">
                  <Loader2 size={18} className="animate-spin text-red-400" />
                  Finding anime...
                </div>
              ) : suggestions.length > 0 ? (
                <div className="p-2">
                  <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                    Anime Suggestions
                  </p>

                  {suggestions.slice(0, 8).map((anime) => (
                    <button
                      key={anime.id}
                      type="button"
                      onClick={() => selectSuggestion(anime)}
                      className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition hover:bg-red-500/10"
                    >
                      {anime.coverImage?.large ? (
                        <img
                          src={anime.coverImage.large}
                          alt={getTitle(anime)}
                          className="h-14 w-10 shrink-0 rounded-md object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md bg-[#191c27]">
                          <Tv size={16} className="text-gray-600" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-xs font-bold text-white">
                          {getTitle(anime)}
                        </h3>

                        <p className="mt-1 text-[10px] text-gray-500">
                          {anime.format || 'Anime'}
                          {anime.seasonYear ? ` • ${anime.seasonYear}` : ''}
                        </p>

                        <div className="mt-1 flex items-center gap-3 text-[10px] text-gray-500">
                          <span className="flex items-center gap-1">
                            <Tv size={11} />
                            {anime.episodes ?? '?'} Episodes
                          </span>

                          <span className="flex items-center gap-1 text-yellow-400">
                            <Star size={11} />
                            {anime.averageScore
                              ? `${(anime.averageScore / 10).toFixed(1)}/10`
                              : 'N/A'}
                          </span>
                        </div>
                      </div>

                      <Search size={14} className="shrink-0 text-gray-500" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-5 text-center text-xs text-gray-400">
                  No suggestions found. Try another name.
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#e50914] to-[#a5000a] px-6 py-3 text-xs font-bold text-white shadow-lg shadow-red-950/20 transition hover:brightness-110 disabled:opacity-50 sm:text-sm"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Search size={16} />
          )}
          Search
        </button>
      </form>

      {/* Messages */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError('')}
            className="shrink-0 font-bold hover:text-red-300"
          >
            Dismiss
          </button>
        </div>
      )}

      {message && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-500/20 bg-green-500/8 p-3 text-xs text-green-400">
          <span className="flex items-center gap-2">
            <Check size={14} />
            {message}
          </span>

          <button
            type="button"
            onClick={() => navigate('/collection')}
            className="flex items-center gap-1 font-bold text-green-300 hover:text-white"
          >
            View Collection
            <ArrowRight size={13} />
          </button>
        </div>
      )}

      {/* Search Results */}
      {searched ? (
        <section className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center gap-3 py-12 text-xs text-gray-400">
              <Loader2 size={24} className="animate-spin text-red-400" />
              Searching anime...
            </div>
          ) : animeList.length > 0 ? (
            <>
              <div>
                <h2 className="text-base font-bold text-white sm:text-lg">
                  Search Results
                </h2>

                <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
                  Found {animeList.length} anime results.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {animeList.map(renderAnimeCard)}
              </div>
            </>
          ) : (
            !error && (
              <div className="rounded-2xl border border-white/10 bg-[#0d0f17] p-10 text-center">
                <Search size={28} className="mx-auto text-gray-600" />

                <p className="mt-3 text-sm font-semibold text-gray-300">
                  No anime found
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Try another name.
                </p>
              </div>
            )
          )}

          <button
            type="button"
            onClick={clearSearch}
            className="text-xs font-bold text-red-400 transition hover:text-red-300"
          >
            ← Back to recommendations
          </button>
        </section>
      ) : (
        <>
          {/* Recommendations */}
          {recommendationsLoading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-xs text-gray-400">
              <Loader2 size={24} className="animate-spin text-red-400" />
              Loading anime recommendations...
            </div>
          ) : (
            <>
              <AnimeSection
                title="Recommended Anime"
                subtitle="Popular titles picked to help you discover something new"
                icon={Sparkles}
                animeList={popularAnime.slice(0, 6)}
                user={user}
                navigate={navigate}
                collectionAnime={collectionAnime}
                watchlistAnime={watchlistAnime}
                savingAnimeId={savingAnimeId}
                savingAction={savingAction}
                addToWatchlist={addToWatchlist}
                moveToCollection={moveToCollection}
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
                savingAnimeId={savingAnimeId}
                savingAction={savingAction}
                addToWatchlist={addToWatchlist}
                moveToCollection={moveToCollection}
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
                savingAnimeId={savingAnimeId}
                savingAction={savingAction}
                addToWatchlist={addToWatchlist}
                moveToCollection={moveToCollection}
              />

              {!trendingAnime.length &&
                !popularAnime.length &&
                !topRatedAnime.length && (
                  <div className="rounded-2xl border border-white/10 bg-[#0d0f17] p-8 text-center">
                    <p className="text-xs text-gray-400">
                      Recommendations are temporarily unavailable.
                    </p>

                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="mt-4 rounded-lg bg-linear-to-r from-[#e50914] to-[#a5000a] px-4 py-2.5 text-xs font-bold text-white transition hover:brightness-110"
                    >
                      Try Again
                    </button>
                  </div>
                )}
            </>
          )}
        </>
      )}
    </div>
  )
}

export default ExploreAnime
