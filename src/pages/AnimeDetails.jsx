
import { useEffect, useState } from 'react'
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
  Library,
  Check,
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

// Discover related anime through AniList relationships.
async function fetchFranchiseEntries(anime, directRelations) {
  const entries = new Map()

  entries.set(anime.id, {
    ...anime,
    relationType: 'MAIN',
  })

  let queue = directRelations.map((edge) => ({
    ...edge.node,
    relationType: edge.relationType,
  }))

  let depth = 0

  while (queue.length > 0 && depth < 3 && entries.size < 40) {
    const nextQueue = []

    for (const item of queue) {
      if (entries.has(item.id) || entries.size >= 40) continue

      entries.set(item.id, item)

      if (depth === 2) continue

      try {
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

        if (!response.ok) continue

        const result = await response.json()

        if (result.errors) {
          console.error('AniList franchise error:', result.errors)
          continue
        }

        const relations = result.data?.Media?.relations?.edges || []

        relations.forEach((edge) => {
          const related = edge.node

          if (
            related?.type === 'ANIME' &&
            !entries.has(related.id) &&
            related.id !== anime.id &&
            !nextQueue.some((existing) => existing.id === related.id)
          ) {
            nextQueue.push({
              ...related,
              relationType: edge.relationType,
            })
          }
        })
      } catch (error) {
        console.error('Franchise lookup error:', error)
      }
    }

    queue = nextQueue
    depth++
  }

  return Array.from(entries.values())
}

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

  const [currentEntry, setCurrentEntry] = useState(null)
  const [checkingEntry, setCheckingEntry] = useState(false)

  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('success')

  // Fetch anime details.
  useEffect(() => {
    if (!validId) return

    const controller = new AbortController()

    async function fetchAnimeDetails() {
      try {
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
            result.errors?.[0]?.message ||
              'Unable to load anime details.',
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

  // Check whether the selected anime is already saved.
  useEffect(() => {
    let active = true

    async function checkSavedAnime() {
      if (!anime?.id || !user?.id) return

      setCheckingEntry(true)

      const { data, error: lookupError } = await supabase
        .from('anime')
        .select('id, is_watchlist, status')
        .eq('user_id', user.id)
        .eq('anilist_id', anime.id)
        .maybeSingle()

      if (!active) return

      if (lookupError) {
        console.error('Anime Check Error:', lookupError)
      } else {
        setCurrentEntry(data || null)
      }

      setCheckingEntry(false)
    }

    checkSavedAnime()

    return () => {
      active = false
    }
  }, [anime?.id, user?.id])

  // Refresh the selected anime's saved status.
  async function refreshCurrentEntry() {
    if (!anime?.id || !user?.id) return

    const { data, error: lookupError } = await supabase
      .from('anime')
      .select('id, is_watchlist, status')
      .eq('user_id', user.id)
      .eq('anilist_id', anime.id)
      .maybeSingle()

    if (lookupError) {
      console.error('Anime Refresh Error:', lookupError)
      return
    }

    setCurrentEntry(data || null)
  }

  // Related anime entries.
  const relatedAnime = (anime?.relations?.edges || [])
    .filter(
      (edge) =>
        edge.node?.type === 'ANIME' &&
        edge.node.id !== anime?.id,
    )
    .filter(
      (edge, index, array) =>
        array.findIndex(
          (item) => item.node.id === edge.node.id,
        ) === index,
    )

  // Add franchise entries to Watchlist only.
  async function addToWatchlist() {
    if (!user) {
      setMessage('Please log in to save anime.')
      setMessageType('error')
      return
    }

    if (!anime || saving) return

    setSaving(true)
    setSavingAction('watchlist')
    setMessage('')

    try {
      const franchiseEntries = await fetchFranchiseEntries(
        anime,
        relatedAnime,
      )

      if (franchiseEntries.length === 0) {
        throw new Error('No anime entries were found.')
      }

      const root = franchiseEntries.reduce((lowest, entry) =>
        entry.id < lowest.id ? entry : lowest,
      )

      const franchiseId = `anilist-${root.id}`
      const franchiseName = getTitle(root)

      const animeIds = franchiseEntries.map((entry) => entry.id)

      const { data: existingEntries, error: lookupError } =
        await supabase
          .from('anime')
          .select('id, anilist_id')
          .eq('user_id', user.id)
          .in('anilist_id', animeIds)

      if (lookupError) throw lookupError

      const existingMap = new Map(
        (existingEntries || []).map((entry) => [
          Number(entry.anilist_id),
          entry,
        ]),
      )

      const rowsToInsert = []
      const updates = []

      franchiseEntries.forEach((entry) => {
        const relationType =
          entry.id === root.id
            ? 'MAIN'
            : entry.relationType || 'RELATED'

        const franchiseFields = {
          franchise_id: franchiseId,
          franchise_name: franchiseName,
          relation_type: relationType,
        }

        const existing = existingMap.get(entry.id)

        if (existing) {
          // Preserve existing collection/watchlist status and progress.
          updates.push(
            supabase
              .from('anime')
              .update(franchiseFields)
              .eq('id', existing.id)
              .eq('user_id', user.id),
          )
        } else {
          rowsToInsert.push({
            user_id: user.id,
            anilist_id: entry.id,
            title: getTitle(entry),
            image_url: entry.coverImage?.large || null,
            anime_type: entry.format || 'Unknown',
            total_episodes: entry.episodes || 0,
            episodes_watched: 0,
            status: 'Planning',
            rating: null,
            is_favourite: false,
            is_watchlist: true,
            ...franchiseFields,
          })
        }
      })

      const updateResults = await Promise.all(updates)

      const failedUpdate = updateResults.find(
        (result) => result.error,
      )

      if (failedUpdate) throw failedUpdate.error

      if (rowsToInsert.length > 0) {
        const { error: insertError } = await supabase
          .from('anime')
          .insert(rowsToInsert)

        if (insertError) throw insertError
      }

      await refreshCurrentEntry()

      setMessage(
        rowsToInsert.length > 0
          ? `${rowsToInsert.length} new anime added to your Watchlist. Existing entries and progress were preserved.`
          : 'Franchise information updated. Your existing anime and progress were preserved.',
      )

      setMessageType('success')
    } catch (err) {
      console.error('Add Watchlist Error:', err)

      setMessage(
        err.message || 'Unable to add the franchise to Watchlist.',
      )
      setMessageType('error')
    } finally {
      setSaving(false)
      setSavingAction('')
    }
  }

  // Save only the selected anime to My Collection.
  async function saveSelectedAnime(status) {
    if (!user) {
      setMessage('Please log in to save anime.')
      setMessageType('error')
      return
    }

    if (!anime || saving) return

    setSaving(true)
    setSavingAction(status === 'Watching' ? 'watching' : 'collection')
    setMessage('')

    try {
      const { data: existing, error: lookupError } = await supabase
        .from('anime')
        .select('id')
        .eq('user_id', user.id)
        .eq('anilist_id', anime.id)
        .maybeSingle()

      if (lookupError) throw lookupError

      if (existing) {
        const { error: updateError } = await supabase
          .from('anime')
          .update({
            status,
            is_watchlist: false,
            title: getTitle(anime),
            image_url:
              anime.coverImage?.large ||
              anime.coverImage?.extraLarge ||
              null,
            anime_type: anime.format || 'Unknown',
            total_episodes: anime.episodes || 0,
          })
          .eq('id', existing.id)
          .eq('user_id', user.id)

        if (updateError) throw updateError
      } else {
        const { error: insertError } = await supabase
          .from('anime')
          .insert({
            user_id: user.id,
            anilist_id: anime.id,
            title: getTitle(anime),
            image_url:
              anime.coverImage?.large ||
              anime.coverImage?.extraLarge ||
              null,
            anime_type: anime.format || 'Unknown',
            total_episodes: anime.episodes || 0,
            episodes_watched: 0,
            status,
            rating: null,
            is_favourite: false,
            is_watchlist: false,
          })

        if (insertError) throw insertError
      }

      await refreshCurrentEntry()

      setMessage(
        status === 'Watching'
          ? `${getTitle(anime)} moved to Currently Watching.`
          : `${getTitle(anime)} added to My Collection.`,
      )

      setMessageType('success')
    } catch (err) {
      console.error('Save Anime Error:', err)

      setMessage(err.message || 'Unable to save this anime.')
      setMessageType('error')
    } finally {
      setSaving(false)
      setSavingAction('')
    }
  }

  // Invalid anime ID.
  if (!validId) {
    return (
      <ErrorScreen
        message="Invalid anime ID."
        onBack={() => navigate(-1)}
      />
    )
  }

  if (loading || !anime || anime.id !== animeId) {
    return (
      <div className="flex min-h-107.5 flex-col items-center justify-center gap-4">
        <Loader2 size={34} className="animate-spin text-[#ff303a]" />
        <p className="text-sm text-gray-400">
          Loading anime details...
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <ErrorScreen
        message={error}
        onBack={() => navigate(-1)}
      />
    )
  }

  const title = getTitle(anime)

  const studioNames =
    anime.studios?.nodes?.map((studio) => studio.name) || []

  const description = cleanDescription(anime.description)

  const isInWatchlist =
    currentEntry && currentEntry.is_watchlist

  return (
    <div className="min-w-0 space-y-5 pb-10 sm:space-y-7">

      {/* Back button */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/8 bg-white/3 px-3 py-2 text-xs font-medium text-gray-400 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-white"
      >
        <ArrowLeft size={15} />
        Back
      </button>

      {/* Hero section */}
      <section className="relative isolate overflow-hidden rounded-2xl border border-white/10 bg-[#101116] shadow-2xl shadow-black/30">

        {anime.bannerImage && (
          <div
            className="absolute inset-0 -z-20 bg-cover bg-center"
            style={{
              backgroundImage: `url(${anime.bannerImage})`,
            }}
          />
        )}

        <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#08090d] via-[#08090d]/90 to-[#08090d]/55" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#08090d] via-transparent to-black/15" />

        <div className="grid gap-5 p-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6 sm:p-7 md:p-9">

          <div className="mx-auto w-36 sm:mx-0 sm:w-full">
            {anime.coverImage?.extraLarge || anime.coverImage?.large ? (
              <img
                src={anime.coverImage?.extraLarge || anime.coverImage?.large}
                alt={title}
                className="aspect-3/4 w-full rounded-xl border border-white/10 object-cover shadow-2xl shadow-black/50"
              />
            ) : (
              <div className="flex aspect-3/4 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-gray-500">
                <Tv size={40} />
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col justify-center">

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-red-400">
                {anime.format || 'Anime'}
              </span>

              {anime.seasonYear && (
                <span className="text-xs text-gray-400">
                  {anime.seasonYear}
                </span>
              )}

              {anime.season && (
                <span className="text-xs text-gray-500">
                  {anime.season}
                </span>
              )}
            </div>

            <h1 className="mt-3 wrap-break-words text-2xl font-black leading-tight text-white sm:text-3xl md:text-4xl">
              {title}
            </h1>

            {anime.title?.romaji && anime.title.romaji !== title && (
              <p className="mt-2 wrap-break-words text-sm text-gray-400">
                {anime.title.romaji}
              </p>
            )}

            {anime.title?.native && (
              <p className="mt-1 wrap-break-words text-sm text-gray-500">
                {anime.title.native}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-300">
              <span className="flex items-center gap-1.5 text-yellow-400">
                <Star size={14} fill="currentColor" />
                {anime.averageScore
                  ? `${(anime.averageScore / 10).toFixed(1)}/10`
                  : 'Not rated'}
              </span>

              <span className="flex items-center gap-1.5">
                <Tv size={14} />
                {anime.episodes ?? '?'} Episodes
              </span>

              <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-gray-300">
                {anime.status?.replaceAll('_', ' ') || 'Unknown'}
              </span>
            </div>

            {!checkingEntry && currentEntry && (
              <div className="mt-4">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-green-500/20 bg-green-500/10 px-3 py-2 text-[11px] font-semibold text-green-400">
                  <Check size={13} />
                  {isInWatchlist
                    ? 'Already in Watchlist'
                    : `In My Collection · ${currentEntry.status}`}
                </span>
              </div>
            )}

            {/* Action buttons */}
            <div className="mt-5 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">

              <button
                type="button"
                onClick={addToWatchlist}
                disabled={saving || checkingEntry}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-blue-500/25 bg-blue-500/10 px-4 py-2.5 text-xs font-bold text-blue-300 transition hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving && savingAction === 'watchlist' ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Bookmark size={15} />
                )}

                Add Franchise to Watchlist
              </button>

              <button
                type="button"
                onClick={() => saveSelectedAnime('Watching')}
                disabled={saving || checkingEntry}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#e50914] to-[#a5000a] px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-red-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving && savingAction === 'watching' ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <PlayCircle size={15} />
                )}

                Move to Watching
              </button>

              <button
                type="button"
                onClick={() => saveSelectedAnime('Planning')}
                disabled={saving || checkingEntry}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-gray-200 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving && savingAction === 'collection' ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Library size={15} />
                )}

                Move to Collection
              </button>

            </div>

            {message && (
              <div
                className={`mt-4 rounded-lg border px-3 py-2.5 text-xs leading-5 ${
                  messageType === 'error'
                    ? 'border-red-500/20 bg-red-500/10 text-red-400'
                    : 'border-green-500/20 bg-green-500/10 text-green-400'
                }`}
              >
                {message}
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate('/collection')}
              className="mt-4 inline-flex min-h-10 items-center gap-2 self-start text-xs font-semibold text-gray-400 transition hover:text-white"
            >
              <PlayCircle size={15} />
              View My Collection
            </button>
          </div>
        </div>
      </section>

      {/* Related anime and franchise */}
      <section className="overflow-hidden rounded-2xl border border-white/8 bg-[#0e0f14]">

        <div className="flex flex-col gap-3 border-b border-white/8 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#e50914]/20 to-transparent text-red-400">
              <Film size={18} />
            </div>

            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">
                Related Anime & Franchise
              </h2>
              <p className="mt-0.5 text-[10px] leading-5 text-gray-500">
                Seasons, sequels, prequels and other related entries
              </p>
            </div>
          </div>

          <span className="self-start rounded-md border border-white/8 bg-white/5 px-2 py-1 text-[10px] text-gray-400 sm:self-auto">
            {relatedAnime.length} Entries
          </span>
        </div>

        {relatedAnime.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 sm:p-4 md:grid-cols-4 lg:grid-cols-5">
            {relatedAnime.map((edge) => {
              const related = edge.node

              return (
                <button
                  type="button"
                  key={related.id}
                  onClick={() => navigate(`/anime/${related.id}`)}
                  className="group min-w-0 overflow-hidden rounded-xl border border-white/8 bg-white/3 text-left transition hover:-translate-y-1 hover:border-red-500/30 hover:bg-red-500/5"
                >
                  <div className="relative overflow-hidden bg-[#17181e]">
                    {related.coverImage?.large ? (
                      <img
                        src={related.coverImage.large}
                        alt={getTitle(related)}
                        loading="lazy"
                        className="aspect-3/4 w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex aspect-3/4 items-center justify-center text-gray-600">
                        <Film size={28} />
                      </div>
                    )}

                    <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent p-2 pt-7">
                      <span className="inline-block rounded-md border border-red-400/20 bg-black/50 px-2 py-1 text-[9px] font-semibold text-red-300">
                        {formatRelation(edge.relationType)}
                      </span>
                    </div>

                    <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                      <ExternalLink size={13} />
                    </div>
                  </div>

                  <div className="p-2.5">
                    <h3 className="line-clamp-2 text-xs font-semibold leading-5 text-gray-200 transition group-hover:text-red-400">
                      {getTitle(related)}
                    </h3>

                    <p className="mt-1 text-[10px] text-gray-500">
                      {related.seasonYear || 'Anime'}
                      {related.format ? ` • ${related.format}` : ''}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            <Film size={27} className="text-gray-600" />
            <p className="mt-3 text-xs font-semibold text-gray-300">
              No related anime found
            </p>
            <p className="mt-1 max-w-sm text-[10px] leading-5 text-gray-500">
              AniList has not provided any related entries for this anime.
            </p>
          </div>
        )}
      </section>

      {/* Genres */}
      <section className="rounded-2xl border border-white/8 bg-[#0e0f14] p-4 sm:p-5">
        <SectionHeading title="Genres" />

        {anime.genres?.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {anime.genres.map((genre) => (
              <span
                key={genre}
                className="rounded-full border border-red-500/15 bg-red-500/8 px-3 py-1.5 text-[11px] font-medium text-red-300"
              >
                {genre}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500">
            No genres available.
          </p>
        )}
      </section>

      {/* Synopsis */}
      <section className="rounded-2xl border border-white/8 bg-[#0e0f14] p-4 sm:p-5">
        <SectionHeading title="Synopsis" />

        {description ? (
          <p className="whitespace-pre-line text-xs leading-7 text-gray-300 sm:text-sm">
            {description}
          </p>
        ) : (
          <p className="text-xs text-gray-500">
            No synopsis available for this anime.
          </p>
        )}
      </section>

      {/* Anime information */}
      <section className="rounded-2xl border border-white/8 bg-[#0e0f14] p-4 sm:p-5">
        <SectionHeading title="Anime Information" />

        <div className="grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          <InfoItem label="Format" value={anime.format} />
          <InfoItem label="Episodes" value={anime.episodes} />

          <InfoItem
            label="Score"
            value={
              anime.averageScore
                ? `${(anime.averageScore / 10).toFixed(1)}/10`
                : null
            }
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

          <InfoItem
            label="Start Date"
            value={formatDate(anime.startDate)}
          />

          <InfoItem
            label="End Date"
            value={formatDate(anime.endDate)}
          />

          <InfoItem
            label="Main Studio"
            value={studioNames.join(', ')}
          />
        </div>
      </section>
    </div>
  )
}

function SectionHeading({ title }) {
  return (
    <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-white">
      <span className="h-4 w-1 rounded-full bg-[#e50914]" />
      {title}
    </h2>
  )
}

function InfoItem({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
        {label}
      </p>

      <p className="mt-1.5 wrap-break-words text-xs font-medium text-gray-200">
        {value || 'Unknown'}
      </p>
    </div>
  )
}

function ErrorScreen({ message, onBack }) {
  return (
    <div className="flex min-h-107.5 flex-col items-center justify-center px-4 text-center">
      <AlertCircle size={34} className="text-red-400" />

      <p className="mt-3 text-sm font-semibold text-red-400">
        {message}
      </p>

      <button
        type="button"
        onClick={onBack}
        className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-linear-to-r from-[#e50914] to-[#a5000a] px-4 py-2.5 text-xs font-semibold text-white transition hover:brightness-110"
      >
        <ArrowLeft size={15} />
        Go Back
      </button>
    </div>
  )
}

export default AnimeDetails
