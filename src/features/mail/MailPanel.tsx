'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Send, User } from 'lucide-react'
import { sanitizeUrl } from '@/shared/lib/sanitize'
import { db, isUnread, MAIL_EVENT, type Thread } from './mail'

interface Message { id: string; thread_id: string; author_id: string; body: string; created_at: string }
interface Person { name: string; avatar?: string }

function Avatar({ person }: { person?: Person }) {
  return person?.avatar ? (
    <img src={sanitizeUrl(person.avatar)} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink-field text-gray-400">
      {person ? <span aria-hidden="true" className="text-sm font-medium">{person.name.charAt(0).toUpperCase()}</span> : <User size={15} />}
    </span>
  )
}

/** The conversation list and the open conversation. Used by the popup and by the Mail page. */
export default function MailPanel({ me }: { me: string }) {
  const [threads, setThreads] = useState<Thread[] | null>(null)
  const [last, setLast] = useState<Record<string, string>>({})
  const [people, setPeople] = useState<Record<string, Person>>({})
  const [openId, setOpenId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const end = useRef<HTMLDivElement>(null)

  const open = threads?.find((t) => t.id === openId) || null
  const otherId = (t: Thread) => (t.owner_id === me ? t.sender_id : t.owner_id)

  const loadThreads = useCallback(async () => {
    const { data, error: failed } = await db().from('mail_threads').select('*').order('last_message_at', { ascending: false })
    if (failed) setError('Mail could not be loaded. Has migration 065 been run?')
    const list: Thread[] = data || []
    setThreads(list)
    if (list.length === 0) return
    const ids = Array.from(new Set([me, ...list.flatMap((t) => [t.owner_id, t.sender_id])]))
    const [profiles, recent] = await Promise.all([
      db().from('profiles').select('user_id, username, display_name, avatar_url').in('user_id', ids),
      db().from('mail_messages').select('thread_id, body').order('created_at', { ascending: false }).limit(200),
    ])
    setPeople(Object.fromEntries((profiles.data || []).map((p: any) => [p.user_id, { name: p.display_name || p.username, avatar: p.avatar_url }])))
    const previews: Record<string, string> = {}
    for (const m of recent.data || []) previews[m.thread_id] ??= m.body
    setLast(previews)
  }, [me])

  useEffect(() => { loadThreads() }, [loadThreads])

  const loadMessages = useCallback(async (id: string) => {
    const { data } = await db().from('mail_messages').select('*').eq('thread_id', id).order('created_at')
    setMessages(data || [])
    await db().rpc('read_mail', { p_thread: id })
    await loadThreads()
    window.dispatchEvent(new Event(MAIL_EVENT))
  }, [loadThreads])

  // While a conversation is open, look for replies every 15 seconds
  useEffect(() => {
    if (!openId) return
    setMessages([])
    setDraft('')
    setError('')
    loadMessages(openId)
    const timer = setInterval(() => document.visibilityState === 'visible' && loadMessages(openId), 15000)
    return () => clearInterval(timer)
  }, [openId, loadMessages])

  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [messages.length])

  const send = async () => {
    if (!open || !draft.trim() || sending) return
    setSending(true)
    setError('')
    const { error: failed } = await db().rpc('reply_mail', { p_thread: open.id, p_body: draft })
    setSending(false)
    if (failed) return setError(failed.message)
    setDraft('')
    await loadMessages(open.id)
  }

  const remove = async (block: boolean) => {
    if (!open || !window.confirm(block ? 'Block this person and delete the conversation?' : 'Delete this conversation for both of you?')) return
    if (block) {
      const { error: failed } = await db().from('mail_blocks').insert({ owner_id: me, blocked_id: open.sender_id })
      // 23505: already blocked
      if (failed && failed.code !== '23505') return setError('Could not block. Try again.')
    }
    const { error: failed } = await db().from('mail_threads').delete().eq('id', open.id)
    if (failed) return setError('Could not delete. Try again.')
    setOpenId(null)
    await loadThreads()
    window.dispatchEvent(new Event(MAIL_EVENT))
  }

  const alert = error && <p role="alert" className="px-4 py-2 text-sm text-red-400">{error}</p>

  if (!open) {
    return (
      <div className="h-full overflow-y-auto">
        {alert}
        {threads === null ? (
          <p className="p-4 text-sm text-gray-500">Loading…</p>
        ) : threads.length === 0 ? (
          <p className="p-4 text-sm text-gray-500">No mail yet. Guestbook messages and replies arrive here.</p>
        ) : (
          <ul className="divide-y divide-ink-line">
            {threads.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => setOpenId(t.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-white/5">
                  <Avatar person={people[otherId(t)]} />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-sm ${isUnread(t, me) ? 'font-semibold text-white' : 'text-gray-300'}`}>{people[otherId(t)]?.name || 'Someone'}</span>
                    <span className="block truncate text-xs text-gray-500">{last[t.id]}</span>
                  </span>
                  {isUnread(t, me) && <span className="h-2 w-2 shrink-0 rounded-full bg-accent"><span className="sr-only">Unread</span></span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-ink-line px-3 py-2">
        <button type="button" onClick={() => setOpenId(null)} aria-label="All mail" className="p-1 text-gray-400 hover:text-white"><ArrowLeft size={16} /></button>
        <Avatar person={people[otherId(open)]} />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{people[otherId(open)]?.name || 'Someone'}</span>
        <button type="button" onClick={() => remove(false)} className="text-xs text-gray-400 hover:text-white">Delete</button>
        {open.owner_id === me && <button type="button" onClick={() => remove(true)} className="text-xs text-red-400 hover:text-red-300">Block</button>}
      </div>

      <ul className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        {messages.map((m) => {
          const mine = m.author_id === me
          return (
            <li key={m.id} className={`flex items-end gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
              <Avatar person={people[m.author_id]} />
              <div className={`flex max-w-[75%] flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <span className="sr-only">{mine ? 'You' : people[m.author_id]?.name || 'Someone'}:</span>
                <p className={`whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${mine ? 'rounded-br-sm bg-accent text-black' : 'rounded-bl-sm bg-ink-field text-gray-100'}`}>{m.body}</p>
                <time dateTime={m.created_at} className="mt-1 text-[11px] text-gray-500">
                  {new Date(m.created_at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </time>
              </div>
            </li>
          )
        })}
        <div ref={end} />
      </ul>

      {alert}
      <div className="flex items-end gap-2 border-t border-ink-line p-3">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // isComposing: Enter is still choosing a word in Vietnamese, Japanese and similar input
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() }
          }}
          maxLength={2000}
          rows={1}
          aria-label="Your reply"
          placeholder="Message"
          className="ui-field max-h-28 min-w-0 flex-1 resize-none"
        />
        <button type="button" onClick={send} disabled={sending || !draft.trim()} aria-label="Send" className="rounded-full bg-accent p-2.5 text-black disabled:opacity-40"><Send size={16} /></button>
      </div>
    </div>
  )
}
