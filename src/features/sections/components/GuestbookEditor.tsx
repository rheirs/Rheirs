'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Trash2 } from 'lucide-react'
import { Block } from '@/shared/lib/types'
import { getSupabaseClient } from '@/shared/lib/supabase'

interface Props {
  block: Block
  sectionId: string
  onUpdate: (updates: Partial<Block>) => void
}

interface Note {
  id: string
  author_name: string | null
  message: string
  status: 'pending' | 'approved'
  created_at: string
}

/**
 * Owner side of the guestbook block: its settings and the moderation queue.
 * Waiting notes come first. Approving and deleting go straight to the database
 * (the owner's row-level rules allow exactly those two actions on their own pages).
 */
export default function GuestbookEditor({ block, sectionId, onUpdate }: Props) {
  const [notes, setNotes] = useState<Note[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const db = getSupabaseClient() as any

  const load = useCallback(async () => {
    const { data, error: loadError } = await db
      .from('guestbook_notes')
      .select('id, author_name, message, status, created_at')
      .eq('section_id', sectionId)
      .eq('block_id', block.id)
      .order('created_at', { ascending: false })
      .limit(200)
    if (loadError) setError('Notes could not be loaded. Has migration 058 been run?')
    else setNotes(data as Note[])
    setLoaded(true)
  }, [db, sectionId, block.id])

  useEffect(() => {
    load()
  }, [load])

  const approve = async (id: string) => {
    setError(null)
    const { error: updateError } = await db.from('guestbook_notes').update({ status: 'approved' }).eq('id', id)
    if (updateError) setError('Could not approve that note.')
    else setNotes((current) => current.map((note) => (note.id === id ? { ...note, status: 'approved' } : note)))
  }

  const remove = async (id: string) => {
    setError(null)
    const { error: deleteError } = await db.from('guestbook_notes').delete().eq('id', id)
    if (deleteError) setError('Could not delete that note.')
    else setNotes((current) => current.filter((note) => note.id !== id))
  }

  const waiting = notes.filter((note) => note.status === 'pending')
  const approved = notes.filter((note) => note.status === 'approved')

  const renderNote = (note: Note) => (
    <li key={note.id} className="flex items-start justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="whitespace-pre-wrap break-words text-sm text-gray-200">{note.message}</p>
        <p className="mt-0.5 text-xs text-gray-500">{note.author_name || 'Anonymous'}</p>
      </div>
      <div className="flex shrink-0 gap-1">
        {note.status === 'pending' && (
          <button type="button" onClick={() => approve(note.id)} className="ui-btn-secondary ui-btn-sm" aria-label="Approve note">
            <Check size={14} aria-hidden="true" /> Approve
          </button>
        )}
        <button type="button" onClick={() => remove(note.id)} className="ui-btn-danger ui-btn-sm" aria-label="Delete note">
          <Trash2 size={14} aria-hidden="true" />
        </button>
      </div>
    </li>
  )

  return (
    <div className="space-y-4">
      <div>
        <label className="ui-label" htmlFor={`gb-prompt-${block.id}`}>
          Heading
        </label>
        <input
          id={`gb-prompt-${block.id}`}
          type="text"
          value={block.content.guestbookPrompt ?? ''}
          onChange={(e) => onUpdate({ content: { ...block.content, guestbookPrompt: e.target.value } })}
          maxLength={80}
          placeholder="Leave a note"
          className="ui-field"
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-xs text-gray-300">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={block.content.guestbookAutoApprove === true}
          onChange={(e) => onUpdate({ content: { ...block.content, guestbookAutoApprove: e.target.checked } })}
        />
        <span>
          Show notes immediately
          <span className="block text-gray-500">
            Off by default: you approve each note first. Turning this on means notes appear without your review.
          </span>
        </span>
      </label>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {loaded && notes.length === 0 && !error && <p className="text-xs text-gray-500">No notes yet.</p>}

      {waiting.length > 0 && (
        <div>
          <p className="text-xs font-medium text-amber-400">{waiting.length} waiting for your approval</p>
          <ul className="divide-y divide-ink-line">{waiting.map(renderNote)}</ul>
        </div>
      )}

      {approved.length > 0 && (
        <div>
          <p className="text-xs font-medium text-gray-400">{approved.length} shown</p>
          <ul className="divide-y divide-ink-line">{approved.map(renderNote)}</ul>
        </div>
      )}
    </div>
  )
}
