'use client'

import { useEffect } from 'react'
import { getSupabaseClient } from '@/shared/lib/supabase'
import { BOOKMARKS_CHANGED } from './updates'

/**
 * Clears the "new items" marker when a page is actually shown. Pass the
 * items_added_at of the rendered copy, so a cached page cannot clear items the
 * visitor has not received. Does nothing for signed-out visitors.
 */
export default function MarkBookmarkSeen({
  sectionId,
  itemsAddedAt,
}: {
  sectionId: string
  itemsAddedAt?: string | null
}) {
  useEffect(() => {
    if (!itemsAddedAt) return
    const supabase = getSupabaseClient()
    let cancelled = false

    async function mark() {
      const { data } = await supabase.auth.getSession()
      if (cancelled || !data.session) return
      const { error } = await (supabase as any).rpc('mark_bookmark_seen', {
        p_section_id: sectionId,
        p_seen_through: itemsAddedAt,
      })
      if (!error) window.dispatchEvent(new Event(BOOKMARKS_CHANGED))
    }

    mark()
    return () => {
      cancelled = true
    }
  }, [sectionId, itemsAddedAt])

  return null
}
