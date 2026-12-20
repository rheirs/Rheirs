'use client'

import { useEffect, useRef, useState } from 'react'
import { getSupabaseBrowserClient } from '@/shared/lib/supabase-browser'

interface ViewTrackerProps {
  sectionId: string
  profileId: string
  isOwner?: boolean
}

export default function ViewTracker({ sectionId, profileId, isOwner }: ViewTrackerProps) {
  const tracked = useRef(false)
  const [shouldTrack, setShouldTrack] = useState(false)

  useEffect(() => {
    async function checkOwnership() {
      if (isOwner !== undefined) {
        setShouldTrack(!isOwner)
        return
      }

      const supabase = getSupabaseBrowserClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setShouldTrack(true)
        return
      }

      const { data: viewer } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle()
      setShouldTrack(viewer?.id !== profileId)
    }

    checkOwnership()
  }, [profileId, isOwner])

  useEffect(() => {
    if (!shouldTrack || tracked.current) {
      return
    }

    const timeout = setTimeout(async () => {
      try {
        await fetch('/api/sections/track-view', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            sectionId,
            profileId,
          }),
        })
        tracked.current = true
      } catch (error) {
        console.error('Failed to track view:', error)
      }
    }, 3000)

    return () => clearTimeout(timeout)
  }, [sectionId, profileId, isOwner])

  // This component doesn't render anything
  return null
}
