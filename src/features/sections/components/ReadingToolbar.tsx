'use client'

import { ArrowLeftRight, BookOpen, GalleryVertical, Square } from 'lucide-react'
import type { ReadingMode } from '../hooks/useReadingLayout'

interface Props {
  mode: ReadingMode
  rtl: boolean
  canSpread: boolean
  onModeChange: (mode: ReadingMode) => void
  onRtlChange: (rtl: boolean) => void
}

const OPTIONS: { value: ReadingMode; label: string; Icon: typeof Square }[] = [
  { value: 'scroll', label: 'Scroll', Icon: GalleryVertical },
  { value: 'single', label: 'Single', Icon: Square },
  { value: 'spread', label: 'Spread', Icon: BookOpen },
]

/**
 * Visitor-side reading layout switch. Sits in the page header so it can be
 * changed without opening settings. Spread needs a wide screen, so it is
 * hidden on phones. Right-to-left matters for manga: it flips page order.
 */
export default function ReadingToolbar({ mode, rtl, canSpread, onModeChange, onRtlChange }: Props) {
  const options = OPTIONS.filter((option) => option.value !== 'spread' || canSpread)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="group" aria-label="Reading layout" className="inline-flex rounded-lg border border-ink-line bg-ink-field p-0.5">
        {options.map(({ value, label, Icon }) => {
          const active = mode === value
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => onModeChange(value)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                active ? 'bg-white text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>

      {mode !== 'scroll' && (
        <button
          type="button"
          aria-pressed={rtl}
          onClick={() => onRtlChange(!rtl)}
          title="Read right to left, for manga"
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
            rtl ? 'border-accent text-white bg-accent-soft' : 'border-ink-line bg-ink-field text-gray-400 hover:text-white'
          }`}
        >
          <ArrowLeftRight size={14} aria-hidden="true" />
          <span>Right to left</span>
        </button>
      )}
    </div>
  )
}
