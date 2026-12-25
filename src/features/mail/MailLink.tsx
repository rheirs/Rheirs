'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { db, isUnread, MAIL_EVENT, type Thread } from './mail'

/** Menu link with the number of conversations waiting for you. Checked when a page loads. */
export default function MailLink({ className, onClick }: { className: string; onClick?: () => void }) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await db().auth.getSession()
      if (!session) return
      const { data } = await db().from('mail_threads').select('*')
      setCount(((data || []) as Thread[]).filter((t) => isUnread(t, session.user.id)).length)
    }
    load()
    window.addEventListener(MAIL_EVENT, load)
    return () => window.removeEventListener(MAIL_EVENT, load)
  }, [])

  return (
    <Link href="/dashboard/mail" className={className} onClick={onClick}>
      Mail
      {count > 0 && (
        <span className="ml-1.5 rounded-full bg-accent px-1.5 py-0.5 text-xs font-semibold text-black">{count}</span>
      )}
    </Link>
  )
}
