'use client'

import { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Heart, Trash2, Bell, BellOff } from 'lucide-react'
import SectionCard from '@/features/sections/components/SectionCard'
import { PublishedSection } from '@/shared/lib/types'
import { BOOKMARKS_CHANGED, hasNewItems } from '@/features/bookmarks/updates'
import { getSupabaseClient } from '@/shared/lib/supabase'
import { useToast } from '@/shared/components/Toast'

interface Bookmark {
  id: string
  created_at: string
  section_id: string
  last_seen_at?: string
  muted?: boolean
  sections: any // Using any to handle Supabase join complexity
}

interface Props {
  initialBookmarks: Bookmark[]
}

export default function BookmarksPageClient({ initialBookmarks }: Props) {
  const [bookmarks, setBookmarks] = useState(initialBookmarks)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const { addToast } = useToast()

  // Coming back from a page can show a cached copy of this list, so ask for a fresh one
  useEffect(() => {
    router.refresh()
  }, [router])
  useEffect(() => {
    setBookmarks(initialBookmarks)
  }, [initialBookmarks])

  const toggleMute = async (sectionId: string, muted: boolean) => {
    const apply = (value: boolean) =>
      setBookmarks((prev) => prev.map((b) => (b.section_id === sectionId ? { ...b, muted: value } : b)))
    apply(muted)
    const { error } = await (getSupabaseClient() as any).rpc('set_bookmark_muted', {
      p_section_id: sectionId,
      p_muted: muted,
    })
    if (error) {
      apply(!muted)
      addToast('error', 'Failed to update notifications for this bookmark')
    } else {
      window.dispatchEvent(new Event(BOOKMARKS_CHANGED))
    }
  }

  // Transform bookmarks data to match PublishedSection interface
  const transformedSections = useMemo(() => {
    return bookmarks
      .filter(b => b.sections) // Filter out any null sections
      .map(bookmark => {
        const section = bookmark.sections
        
        // Handle the nested profiles data - could be array or object
        const profileData = Array.isArray(section.profiles) 
          ? section.profiles[0] 
          : section.profiles

        return {
          id: section.id,
          title: section.title || 'Untitled',
          blocks: section.blocks || [],
          view_count: 0,
          published_at: section.created_at,
          is_nsfw: section.is_nsfw || false,
          creator: {
            username: profileData?.username || 'unknown',
            display_name: profileData?.display_name,
            avatar_url: profileData?.avatar_url,
          },
          _bookmarkId: bookmark.id,
          _sectionId: bookmark.section_id,
          _hasNew: hasNewItems(bookmark, section),
          // undefined until migration 059 is applied, which hides the mute button
          _muted: bookmark.muted,
        }
      })
      // Updated pages first; otherwise keep newest-bookmarked order
      .sort((a, b) => Number(b._hasNew) - Number(a._hasNew))
  }, [bookmarks])

  const removeBookmark = async (sectionId: string) => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section_id: sectionId }),
      })

      if (response.ok) {
        setBookmarks((prev) => prev.filter(b => b.section_id !== sectionId))
        window.dispatchEvent(new Event(BOOKMARKS_CHANGED))
      }
    } catch (error) {
      console.error('Failed to remove bookmark:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-serif font-bold text-white mb-2 flex items-center gap-3">
            <Heart className="w-8 h-8 text-red-500 fill-current" />
            My Bookmarks
          </h1>
          <p className="text-gray-400">
            {transformedSections.length} saved {transformedSections.length === 1 ? 'section' : 'sections'}
          </p>
        </div>

        {transformedSections.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {transformedSections.map((section: any) => (
              <div key={section._bookmarkId} className="relative group">
                <div className={section._hasNew ? 'rounded-lg ring-2 ring-blue-500' : ''}>
                  <SectionCard section={section as PublishedSection} hideRecencyBadges />
                </div>

                <div className="mt-2 flex min-h-[1.75rem] items-center justify-between gap-2">
                  {section._hasNew ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400">
                      <span className="h-2 w-2 rounded-full bg-blue-500" />
                      New items
                    </span>
                  ) : (
                    <span />
                  )}
                  {section._muted !== undefined && (
                    <button
                      type="button"
                      onClick={() => toggleMute(section._sectionId, !section._muted)}
                      aria-pressed={section._muted}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-gray-500 hover:text-white"
                    >
                      {section._muted ? <BellOff size={14} /> : <Bell size={14} />}
                      {section._muted ? 'Muted' : 'Mute'}
                    </button>
                  )}
                </div>
                
                <button
                  onClick={() => removeBookmark(section._sectionId)}
                  disabled={isLoading}
                  className="absolute top-4 right-4 p-2 bg-black/80 border border-gray-700 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-900/50 hover:border-red-700"
                  title="Remove bookmark"
                >
                  <Trash2 size={16} className="text-red-400" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <Heart className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-2xl font-semibold text-gray-300 mb-2">
              No bookmarks yet
            </h3>
            <p className="text-gray-500 mb-6">
              Browse profiles and bookmark the work you love!
            </p>
            <a
              href="/creators"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Browse Profiles
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
