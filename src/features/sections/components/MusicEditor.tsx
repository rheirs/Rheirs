'use client'

import { ChevronDown, ChevronUp, X } from 'lucide-react'
import { Block } from '@/shared/lib/types'
import MusicSearch from '@/features/music/components/MusicSearch'

const MAX_TRACKS = 50

export default function MusicEditor({ block, onUpdate }: { block: Block; onUpdate: (updates: Partial<Block>) => void }) {
  const tracks = block.content.tracks || []
  const save = (next: typeof tracks) => onUpdate({ content: { ...block.content, tracks: next } })

  const move = (from: number, to: number) => {
    const next = [...tracks]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    save(next)
  }

  return (
    <div className="space-y-2">
      {tracks.map((track, i) => (
        <div key={`${track.url}-${i}`} className="flex items-center gap-2 rounded border border-ink-line px-3 py-2">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm text-gray-200">{track.title}</div>
            <div className="truncate text-xs text-gray-500">{track.artist || track.provider}</div>
          </div>
          <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move ${track.title} up`} className="p-1 text-gray-500 hover:text-white disabled:opacity-20">
            <ChevronUp size={14} />
          </button>
          <button type="button" onClick={() => move(i, i + 1)} disabled={i === tracks.length - 1} aria-label={`Move ${track.title} down`} className="p-1 text-gray-500 hover:text-white disabled:opacity-20">
            <ChevronDown size={14} />
          </button>
          <button type="button" onClick={() => save(tracks.filter((_, n) => n !== i))} aria-label={`Remove ${track.title}`} className="p-1 text-gray-500 hover:text-red-400">
            <X size={14} />
          </button>
        </div>
      ))}

      {tracks.length < MAX_TRACKS ? (
        <MusicSearch onSelect={(track) => save([...tracks, track])} />
      ) : (
        <p className="text-xs text-gray-500">This block is full ({MAX_TRACKS} songs). Add another Music block for more.</p>
      )}
    </div>
  )
}
