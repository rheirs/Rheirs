'use client'

import { useEffect, useState } from 'react'
import Navbar from '@/shared/components/Navbar'
import MailPanel from '@/features/mail/MailPanel'
import { db } from '@/features/mail/mail'

export default function MailPage() {
  const [me, setMe] = useState('')

  useEffect(() => {
    db().auth.getSession().then(({ data: { session } }: any) =>
      session ? setMe(session.user.id) : window.location.assign('/login'))
  }, [])

  return (
    <div className="min-h-screen text-white">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="font-serif text-3xl">Mail</h1>
        <div className="theme-float mt-6 h-[70vh] overflow-hidden rounded-2xl border border-ink-line">
          {me && <MailPanel me={me} />}
        </div>
      </main>
    </div>
  )
}
