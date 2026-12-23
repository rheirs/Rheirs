'use client'

import { FormEvent, useCallback, useEffect, useState } from 'react'
import { Block } from '@/shared/lib/types'
import { getSupabaseClient } from '@/shared/lib/supabase'

interface Props {
  block: Block
  sectionId: string
}

interface Note {
  id: string
  author_name: string | null
  message: string
  created_at: string
}

const MAX_MESSAGE = 280
const MAX_NAME = 40
const NOTES_SHOWN = 50

function formatDate(value: string) {
  try {
    return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return ''
  }
}

/**
 * Guestbook block (migration 058): a short "leave a note" form and the approved notes.
 * It is opt-in for the page owner, and notes wait for their approval unless they turned
 * that off. Notes are plain text only (React escapes them), with no links allowed.
 */
export default function GuestbookBlock({ block, sectionId }: Props) {
  const [notes, setNotes] = useState<Note[] | null>(null)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [website, setWebsite] = useState('') // honeypot, hidden from people
  const [sending, setSending] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const prompt = block.content.guestbookPrompt?.trim() || 'Leave a note'

  const loadNotes = useCallback(async () => {
    const { data, error } = await (getSupabaseClient() as any)
      .from('guestbook_notes')
      .select('id, author_name, message, created_at')
      .eq('section_id', sectionId)
      .eq('block_id', block.id)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(NOTES_SHOWN)
    // Before migration 058 the table does not exist: show an empty guestbook, not an error
    setNotes(error ? [] : (data as Note[]))
  }, [sectionId, block.id])

  useEffect(() => {
    loadNotes()
  }, [loadNotes])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (sending || message.trim().length === 0) return

    setSending(true)
    setFeedback(null)
    try {
      const response = await fetch('/api/guestbook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sectionId, blockId: block.id, name, message, website }),
      })
      const data = await response.json().catch(() => ({}))

      if (response.ok) {
        setMessage('')
        if (data.status === 'approved') {
          setFeedback({ kind: 'ok', text: 'Thanks, your note is up.' })
          loadNotes()
        } else {
          setFeedback({ kind: 'ok', text: 'Thanks! Your note will appear once the page owner approves it.' })
        }
      } else {
        setFeedback({ kind: 'error', text: data.error || 'Could not send your note. Please try again.' })
      }
    } catch {
      setFeedback({ kind: 'error', text: 'Could not send your note. Please try again.' })
    } finally {
      setSending(false)
    }
  }

  return (
    <section aria-label="Guestbook" className="ui-card space-y-5 p-5">
      <h3 className="text-lg font-serif">{prompt}</h3>

      <form onSubmit={submit} className="space-y-3">
        <div>
          <label htmlFor={`gb-name-${block.id}`} className="ui-label">
            Name (optional)
          </label>
          <input
            id={`gb-name-${block.id}`}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={MAX_NAME}
            autoComplete="off"
            className="ui-field"
          />
        </div>

        <div>
          <label htmlFor={`gb-message-${block.id}`} className="ui-label">
            Note
          </label>
          <textarea
            id={`gb-message-${block.id}`}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={MAX_MESSAGE}
            rows={3}
            className="ui-field resize-y"
          />
          <p className="mt-1 text-right text-xs text-gray-500">
            {message.length} / {MAX_MESSAGE}
          </p>
        </div>

        {/* Honeypot: people never see this; bots that fill every field give themselves away */}
        <div aria-hidden="true" className="hidden">
          <label>
            Website
            <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={sending || message.trim().length === 0} className="ui-btn-primary">
            {sending ? 'Sending…' : 'Send note'}
          </button>
          <p role="status" className={`text-sm ${feedback?.kind === 'error' ? 'text-red-400' : 'text-gray-400'}`}>
            {feedback?.text}
          </p>
        </div>
        <p className="text-xs text-gray-500">Plain text only, no links.</p>
      </form>

      {notes === null ? null : notes.length === 0 ? (
        <p className="text-sm text-gray-500">No notes yet. Be the first.</p>
      ) : (
        <ul className="divide-y divide-ink-line border-t border-ink-line">
          {notes.map((note) => (
            <li key={note.id} className="py-3">
              <p className="whitespace-pre-wrap break-words text-sm text-gray-200">{note.message}</p>
              <p className="mt-1 text-xs text-gray-500">
                {note.author_name || 'Anonymous'} · {formatDate(note.created_at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
