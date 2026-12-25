'use client'

import { FormEvent, useEffect, useState } from 'react'
import Link from 'next/link'
import { Block } from '@/shared/lib/types'
import { db, MAIL_EVENT } from '@/features/mail/mail'

interface Props { block: Block; sectionId: string }

/** A private letterbox: a signed-in visitor writes, and both sides carry on in Mail. */
export default function GuestbookBlock({ block, sectionId }: Props) {
  const [who, setWho] = useState<'loading' | 'out' | 'owner' | 'visitor'>('loading')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const prompt = block.content.guestbookPrompt?.trim() || 'Leave a note'

  useEffect(() => {
    const check = async () => {
      const { data: { session } } = await db().auth.getSession()
      if (!session) return setWho('out')
      const { data } = await db().from('sections').select('profiles!inner(user_id)').eq('id', sectionId).maybeSingle()
      setWho(data?.profiles?.user_id === session.user.id ? 'owner' : 'visitor')
    }
    check()
  }, [sectionId])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (sending || !message.trim()) return
    setSending(true)
    const { error } = await db().rpc('start_mail', { p_section: sectionId, p_body: message })
    setSending(false)
    if (error) return setFeedback({ ok: false, text: error.message })
    setMessage('')
    setFeedback({ ok: true, text: 'Sent. Replies arrive in your Mail.' })
    window.dispatchEvent(new Event(MAIL_EVENT))
  }

  return (
    <section aria-label="Guestbook" className="ui-card space-y-3 p-5">
      <h3 className="text-lg font-serif">{prompt}</h3>
      {who === 'out' && (
        <p className="text-sm text-gray-400"><Link href="/login" className="underline">Sign in</Link> to send a private message.</p>
      )}
      {who === 'owner' && (
        <p className="text-sm text-gray-400">Messages sent here arrive in your <Link href="/dashboard/mail" className="underline">Mail</Link>.</p>
      )}
      {who === 'visitor' && (
        <form onSubmit={submit} className="space-y-3">
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} rows={3} aria-label="Your message" placeholder="Say something…" className="ui-field w-full resize-y" />
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={sending || !message.trim()} className="ui-btn-primary ui-btn-sm disabled:opacity-40">{sending ? 'Sending…' : 'Send'}</button>
            <p role="status" className={`text-sm ${feedback?.ok === false ? 'text-red-400' : 'text-gray-400'}`}>{feedback?.text}</p>
          </div>
          <p className="text-xs text-gray-500">Only you and the page owner can read this.</p>
        </form>
      )}
    </section>
  )
}
