'use client'

import { useEffect, useState } from 'react'
import { getSupabaseBrowserClient } from '@/shared/lib/supabase-browser'
import type { ProfileCategory, Section } from '@/shared/lib/types'

/**
 * "Only you" sections, for the owner looking at their own profile. The public page is cached and
 * shared, so they are never rendered on the server: they are loaded in the owner's browser with
 * the owner's session, and the database rules decide what comes back.
 */
export function useOwnHiddenSections(profileId: string, isOwner: boolean) {
  const [data, setData] = useState<{ sections: Section[]; categories: ProfileCategory[] } | null>(null)

  useEffect(() => {
    if (!isOwner) return setData(null)
    let cancelled = false
    const supabase = getSupabaseBrowserClient() as any

    Promise.all([
      supabase.from('sections').select('*').eq('profile_id', profileId).eq('visible', false),
      supabase.from('profile_categories').select('*').eq('profile_id', profileId),
    ]).then(([sections, categories]) => {
      if (cancelled) return
      if (sections.error) return console.error('Could not load your hidden sections:', sections.error)
      setData({ sections: sections.data || [], categories: categories.data || [] })
    })

    return () => {
      cancelled = true
    }
  }, [profileId, isOwner])

  return data
}
