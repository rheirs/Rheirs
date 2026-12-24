'use client'

import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { Block } from '@/shared/lib/types'

const MAX_LENGTH = 4000
const MAX_THOUGHTS = 200

export default function ThoughtsEditor({ block, onUpdate }: { block: Block; onUpdate: (updates: Partial<Block>) => void }) {
  const thoughts = block.content.thoughts || []
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<string | null>(null)

  const save = (next: typeof thoughts) => onUpdate({ content: { ...block.content, thoughts: next } })

  const reset = () => {
    setDraft('')
    setEditing(null)
  }

  const submit = () => {
    const text = draft.trim()
    if (!text) return
    const now = new Date().toISOString()
    save(
      editing
        ? thoughts.map((t) => (t.id === editing ? { ...t, text, editedAt: now } : t))
        : [{ id: `t_${Date.now()}`, text, createdAt: now }, ...thoughts]
    )
    reset()
  }

  return (
    <div className="space-y-2">
      <textarea
        value={draft}
        maxLength={MAX_LENGTH}
        rows={4}
        onChange={(e) => setDraft(e.target.value)}
        className="ui-field w-full"
        placeholder="What are you thinking?"
        aria-label="Write a thought"
      />
      <div className="flex items-center gap-3">
        <button type="button" onClick={submit} disabled={!draft.trim() || (!editing && thoughts.length >= MAX_THOUGHTS)} className="ui-btn-primary ui-btn-sm disabled:opacity-40">
          {editing ? 'Save edit' : 'Post'}
        </button>
        {editing && (
          <button type="button" onClick={reset} className="text-xs text-gray-400 hover:text-white">Cancel</button>
        )}
        {thoughts.length >= MAX_THOUGHTS && (
          <span className="text-xs text-gray-500">This block is full. Add another Thoughts block.</span>
        )}
      </div>

      <ul className="max-h-72 divide-y divide-ink-line overflow-y-auto">
        {thoughts.map((t) => (
          <li key={t.id} className="flex items-start gap-2 py-2">
            <div className="min-w-0 flex-1">
              <div className="text-xs text-gray-500">{new Date(t.createdAt).toLocaleString()}</div>
              <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm text-gray-200">{t.text}</p>
            </div>
            <button type="button" aria-label="Edit thought" onClick={() => { setEditing(t.id); setDraft(t.text) }} className="p-1 text-gray-500 hover:text-white">
              <Pencil size={14} />
            </button>
            <button
              type="button"
              aria-label="Delete thought"
              onClick={() => {
                save(thoughts.filter((x) => x.id !== t.id))
                if (editing === t.id) reset()
              }}
              className="p-1 text-gray-500 hover:text-red-400"
            >
              <Trash2 size={14} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
