'use client'

import { ExternalLink, Music, Pause, Play } from 'lucide-react'
import { Block } from '@/shared/lib/types'
import { useAudioPlayer } from '@/shared/contexts/AudioPlayerContext'
import { sanitizeUrl } from '@/shared/lib/sanitize'
import { embedFor, isAppleLink, isApplePreview, type MusicTrack } from '@/shared/lib/music'

function AppleRow({ track }: { track: MusicTrack }) {
  const { state, play, togglePlay } = useAudioPlayer()
  const current = state.audioUrl === track.previewUrl
  const playing = current && state.isPlaying

  return (
    <div className="flex items-center gap-3 rounded-lg border border-ink-line p-2">
      <button
        type="button"
        onClick={() => (current ? togglePlay() : play(track.previewUrl!, track.title, track.artist, track.artworkUrl))}
        aria-label={`${playing ? 'Pause' : 'Play'} preview of ${track.title}`}
        className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-gray-800 outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {track.artworkUrl ? (
          <img src={sanitizeUrl(track.artworkUrl)} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <Music size={18} className="text-gray-500" />
        )}
        <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white">
          {playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-gray-200">{track.title}</div>
        {track.artist && <div className="truncate text-xs text-gray-500">{track.artist}</div>}
      </div>
      {isAppleLink(track.url) && (
        <a href={track.url} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-1 px-2 text-xs text-gray-400 hover:text-white">
          Apple Music <ExternalLink size={12} />
        </a>
      )}
    </div>
  )
}

export default function MusicBlock({ block }: { block: Block }) {
  const tracks = block.content.tracks || []
  if (tracks.length === 0) return null

  return (
    <div className="my-6 space-y-2">
      {tracks.map((track, i) => {
        if (track.provider === 'apple') {
          return isApplePreview(track.previewUrl) ? <AppleRow key={`${track.url}-${i}`} track={track} /> : null
        }
        const embed = embedFor(track.url)
        return embed ? (
          <iframe
            key={`${track.url}-${i}`}
            src={embed.src}
            height={embed.height}
            title={track.title}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            allow="encrypted-media; clipboard-write"
            className="block w-full rounded-xl border-0"
          />
        ) : null
      })}
    </div>
  )
}
