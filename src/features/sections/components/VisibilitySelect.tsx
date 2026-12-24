'use client'

import { Globe, Lock } from 'lucide-react'

/** Who can see a section. The same control everywhere it can be changed. */
export default function VisibilitySelect({
  visible,
  title,
  onChange,
}: {
  visible: boolean
  title: string
  onChange: (visible: boolean) => void
}) {
  const Icon = visible ? Globe : Lock
  return (
    <label className="flex shrink-0 items-center gap-1.5 text-xs text-gray-400">
      <Icon size={13} aria-hidden="true" />
      <span className="hidden sm:inline">Visible to</span>
      <select
        value={visible ? 'everyone' : 'me'}
        onChange={(e) => onChange(e.target.value === 'everyone')}
        aria-label={`Who can see ${title}`}
        className="rounded-lg border border-ink-line bg-black px-2 py-1.5 text-xs text-white outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <option value="everyone">Everyone</option>
        <option value="me">Only you</option>
      </select>
    </label>
  )
}
