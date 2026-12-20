'use client'

import { useState, useEffect } from 'react'
import { Heart } from 'lucide-react'
import { getSupabaseClient } from '@/shared/lib/supabase'
import { useToast } from './Toast'

interface BookmarkButtonProps {
  sectionId: string
  initialBookmarked?: boolean
  className?: string
}

export default function BookmarkButton({ 
  sectionId, 
  initialBookmarked = false,
  className = '' 
}: BookmarkButtonProps) {
  const [isBookmarked, setIsBookmarked] = useState(initialBookmarked)
  const [loading, setLoading] = useState(false)
  const [viewerProfileId, setViewerProfileId] = useState<string | null>(null)
  const { addToast } = useToast()
  const supabase = getSupabaseClient()

  useEffect(() => {
    let cancelled = false

    async function load() {
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) return

      const { data: viewer } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', auth.user.id)
        .maybeSingle()
      if (!viewer || cancelled) return
      setViewerProfileId(viewer.id)

      try {
        const { data } = await supabase
          .from('bookmarks')
          .select('id')
          .eq('profile_id', viewer.id)
          .eq('section_id', sectionId)
          .maybeSingle()
        if (!cancelled) setIsBookmarked(!!data)
      } catch (error) {
        console.error('Failed to check bookmark status:', error)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [sectionId, supabase])

  const handleToggle = async () => {
    if (!viewerProfileId) {
      addToast('info', 'Please log in to bookmark sections')
      return
    }

    setLoading(true)

    try {
      if (isBookmarked) {
        const { error } = await supabase
          .from('bookmarks')
          .delete()
          .eq('profile_id', viewerProfileId)
          .eq('section_id', sectionId)

        if (error) throw error

        setIsBookmarked(false)
        addToast('info', 'Bookmark removed')
      } else {
        const { error } = await supabase
          .from('bookmarks')
          .insert({
            profile_id: viewerProfileId,
            section_id: sectionId,
          })

        if (error) throw error

        setIsBookmarked(true)
        addToast('success', 'Bookmarked!')
      }
    } catch (error) {
      console.error('Failed to toggle bookmark:', error)
      addToast('error', 'Failed to update bookmark')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`inline-flex items-center gap-2 transition-colors disabled:opacity-50 ${
        isBookmarked 
          ? 'text-red-600 hover:text-red-700' 
          : 'text-gray-600 hover:text-red-600'
      } ${className}`}
      title={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
    >
      <Heart 
        size={20} 
        className={isBookmarked ? 'fill-current' : ''} 
      />
      <span className="text-sm">
        {isBookmarked ? 'Bookmarked' : 'Bookmark'}
      </span>
    </button>
  )
}
