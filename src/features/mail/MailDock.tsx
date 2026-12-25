'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Mail, X } from 'lucide-react'
import MailPanel from './MailPanel'
import { db, isUnread, MAIL_EVENT, type Thread } from './mail'

/** The round mail button in the corner, and the popup it opens. Signed-in people only. */
export default function MailDock() {
  const pathname = usePathname()
  const [me, setMe] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(0)
  const [reading, setReading] = useState(false)

  // Out of the way while scrolling down through a page; back on the first scroll up
  useEffect(() => {
    let lastY = window.scrollY
    setReading(false)
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - lastY) < 8) return
      setReading(y > lastY && y > 100)
      lastY = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await db().auth.getSession()
      setMe(session?.user.id || null)
      if (!session) return setOpen(false)
      const { data } = await db().from('mail_threads').select('*')
      setCount(((data || []) as Thread[]).filter((t) => isUnread(t, session.user.id)).length)
    }
    load()
    window.addEventListener(MAIL_EVENT, load)
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), 60000)
    return () => {
      window.removeEventListener(MAIL_EVENT, load)
      clearInterval(timer)
    }
  }, [pathname])

  if (!me || pathname === '/dashboard/mail' || pathname?.startsWith('/embed')) return null

  return (
    <>
      {open && (
        <div role="dialog" aria-label="Mail" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          className="theme-float fixed bottom-24 right-4 z-[105] flex h-[28rem] max-h-[70vh] w-[22rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-ink-line text-white shadow-2xl sm:right-6">
          <div className="flex items-center justify-between border-b border-ink-line px-4 py-3">
            <h2 className="font-serif text-lg">Mail</h2>
            <button type="button" autoFocus onClick={() => setOpen(false)} aria-label="Close mail" className="text-gray-400 hover:text-white"><X size={16} /></button>
          </div>
          <div className="min-h-0 flex-1"><MailPanel me={me} /></div>
        </div>
      )}
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={count ? `Mail, ${count} unread` : 'Mail'}
        className={`theme-float fixed bottom-4 right-4 z-[105] h-12 w-12 items-center justify-center rounded-full border border-ink-line text-accent shadow-2xl transition focus-visible:translate-y-0 focus-visible:opacity-100 sm:bottom-6 sm:right-6 sm:flex sm:h-14 sm:w-14 ${
          count || open ? 'flex' : 'hidden'
        } ${reading && !open ? 'pointer-events-none translate-y-24 opacity-0' : ''}`}>
        <Mail size={22} />
        {count > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-accent px-1.5 text-xs font-semibold text-black">{count}</span>}
      </button>
    </>
  )
}
