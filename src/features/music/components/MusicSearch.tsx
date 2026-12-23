'use client'

import { useEffect, useState } from 'react'
import { Music, Plus, Search } from 'lucide-react'
import type { MusicTrack } from '@/shared/lib/music'
import { sanitizeUrl } from '@/shared/lib/sanitize'

const NAMES = { apple: 'Apple Music, 30s preview', spotify: 'Spotify', soundcloud: 'SoundCloud' }

/** One field for both: type to search songs, or paste a Spotify / SoundCloud link. */
export default function MusicSearch({ onSelect }: { onSelect: (track: MusicTrack) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<MusicTrack[]>([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    const q = query.trim()
    setResults([])
    if (q.length < 2) {
      setMessage('')
      return
    }
    const controller = new AbortController()
    setMessage('Searching...')
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/music?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        const data = await res.json()
        if (!res.ok) return setMessage(data.error || 'Search failed. Try again.')
        setResults(data.tracks)
        setMessage(data.tracks.length ? '' : 'No songs found. Try another title, or paste a link.')
      } catch {
        if (!controller.signal.aborted) setMessage('Search failed. Check your connection.')
      }
    }, 500)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  return (
    <div>
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          className="ui-field py-2.5 pl-9"
          placeholder="Search songs, or paste a Spotify or SoundCloud link"
          aria-label="Search for music"
        />
      </div>

      {message && <p role="status" className="mt-2 text-xs text-gray-500">{message}</p>}

      {results.length > 0 && (
        <ul className="mt-2 max-h-72 overflow-y-auto rounded-lg border border-ink-line">
          {results.map((track) => (
            <li key={track.url}>
              <button
                type="button"
                onClick={() => {
                  onSelect(track)
                  setQuery('')
                }}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-white/5 focus-visible:bg-white/10 outline-none"
              >
                {track.artworkUrl ? (
                  <img src={sanitizeUrl(track.artworkUrl)} alt="" className="h-10 w-10 shrink-0 rounded object-cover" />
                ) : (
                  <Music size={16} className="mx-3 shrink-0 text-gray-500" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-white">{track.title}</span>
                  <span className="block truncate text-xs text-gray-500">
                    {[track.artist, NAMES[track.provider]].filter(Boolean).join(', ')}
                  </span>
                </span>
                <Plus size={16} className="shrink-0 text-gray-500" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
