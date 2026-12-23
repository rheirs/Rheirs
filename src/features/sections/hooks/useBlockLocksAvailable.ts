'use client'

import { useEffect, useState } from 'react'
import { getSupabaseBrowserClient } from '@/shared/lib/supabase-browser'

// Probed once per page load and shared by every block editor
let probe: Promise<boolean> | null = null

/**
 * Whether "Require a code" is installed on the database (migration 057).
 * The option is hidden until it is: without the trigger, a code and the block's
 * content would be saved in the public page data instead of being protected.
 */
export function useBlockLocksAvailable(): boolean {
  const [available, setAvailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!probe) {
      probe = Promise.resolve(
        (getSupabaseBrowserClient() as any).rpc('get_owner_locked_blocks', {
          p_profile_id: '00000000-0000-0000-0000-000000000000',
        })
      )
        .then(({ error }: { error: unknown }) => !error)
        .catch(() => false)
    }
    probe.then((ok) => {
      if (!cancelled) setAvailable(ok)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return available
}
