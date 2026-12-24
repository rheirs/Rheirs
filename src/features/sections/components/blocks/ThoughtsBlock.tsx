'use client'

import { useEffect, useState } from 'react'
import { Block } from '@/shared/lib/types'

export default function ThoughtsBlock({ block }: { block: Block }) {
  const [oldestFirst, setOldestFirst] = useState(false)
  // Dates are formatted after mount, so they use the reader's own language and time zone
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const thoughts = [...(block.content.thoughts || [])].sort((a, b) =>
    oldestFirst ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)
  )
  if (thoughts.length === 0) return null

  const day = (iso: string) =>
    mounted ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : ''
  const time = (iso: string) =>
    mounted ? new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : ''

  return (
    <div className="my-6">
      <div className="mb-2 flex justify-end gap-1 text-xs">
        {[false, true].map((oldest) => (
          <button
            key={String(oldest)}
            type="button"
            aria-pressed={oldestFirst === oldest}
            onClick={() => setOldestFirst(oldest)}
            className={`rounded-full px-3 py-1 ${oldestFirst === oldest ? 'bg-white text-black' : 'text-gray-400 hover:text-white'}`}
          >
            {oldest ? 'Oldest' : 'Newest'}
          </button>
        ))}
      </div>

      {/* Keyed by order so switching starts again from the top */}
      <div key={String(oldestFirst)} tabIndex={0} aria-label="Thoughts" className="max-h-[32rem] overflow-y-auto pr-2">
        {thoughts.map((t, i) => (
          <article key={t.id}>
            {(i === 0 || day(thoughts[i - 1].createdAt) !== day(t.createdAt)) && (
              <div className="flex items-center gap-3 py-3 text-xs text-gray-500">
                <span className="h-px flex-1 bg-ink-line" />
                {day(t.createdAt)}
                <span className="h-px flex-1 bg-ink-line" />
              </div>
            )}
            <div className="py-2">
              <time dateTime={t.createdAt} className="text-xs text-gray-500">
                {time(t.createdAt)}
                {t.editedAt && ' (edited)'}
              </time>
              <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed text-gray-200">{t.text}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
