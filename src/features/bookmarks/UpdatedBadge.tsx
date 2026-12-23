'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { BOOKMARKS_CHANGED, countUpdatedBookmarks } from './updates'

/** Count of updated bookmarks, shown next to the Bookmarks link. */
export function useUpdatedBookmarkCount(userId: string | undefined): number {
  const [count, setCount] = useState(0)
  const pathname = usePathname()

  useEffect(() => {
    if (!userId) {
      setCount(0)
      return
    }
    let cancelled = false
    const load = () => countUpdatedBookmarks().then((n) => !cancelled && setCount(n))

    load()
    window.addEventListener(BOOKMARKS_CHANGED, load)
    window.addEventListener('focus', load)
    return () => {
      cancelled = true
      window.removeEventListener(BOOKMARKS_CHANGED, load)
      window.removeEventListener('focus', load)
    }
  }, [userId, pathname])

  return count
}

export default function UpdatedBadge({ count }: { count: number }) {
  if (count < 1) return null
  return (
    <span className="ml-1.5 inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-blue-600 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
      {count > 99 ? '99+' : count}
      <span className="sr-only"> updated</span>
    </span>
  )
}
