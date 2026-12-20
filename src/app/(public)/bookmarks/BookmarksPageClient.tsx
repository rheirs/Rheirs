'use client'

import { useEffect, useState } from 'react'
import { getSupabaseClient } from '@/shared/lib/supabase'
import Link from 'next/link'
import Image from 'next/image'
import { Heart, Loader2 } from 'lucide-react'

interface Bookmark {
  id: string
  section_id: string
  created_at: string
  section: {
    id: string
    title: string
    og_image_url: string | null
    is_nsfw: boolean
    profile: {
      username: string
      display_name: string | null
      avatar_url: string | null
    }
  }
}

export default function BookmarksPageClient() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<{ id: string } | null>(null)

  useEffect(() => {
    loadBookmarks()
  }, [])

  const loadBookmarks = async () => {
    const supabase = getSupabaseClient()
    
    const { data: { user: currentUser } } = await supabase.auth.getUser()
    
    if (!currentUser) {
      setLoading(false)
      return
    }

    setUser(currentUser)

    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', currentUser.id)
      .single()

    if (!profile) {
      setLoading(false)
      return
    }

    const { data, error } = await supabase
      .from('bookmarks')
      .select(`
        id,
        section_id,
        created_at,
        sections!inner (
          id,
          title,
          og_image_url,
          is_nsfw,
          profiles!inner (
            username,
            display_name,
            avatar_url
          )
        )
      `)
      .eq('profile_id', profile.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error loading bookmarks:', error)
    } else {
      setBookmarks(data as any || [])
    }

    setLoading(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <Heart size={48} className="mx-auto text-gray-400 mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Bookmarks
          </h1>
          <p className="text-gray-600 mb-6">
            Sign in to save and view your bookmarked sections
          </p>
          <Link
            href="/login"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Your Bookmarks
          </h1>
          <p className="text-gray-600">
            {bookmarks.length === 0 
              ? 'No bookmarks yet. Start exploring and save sections you like!'
              : `${bookmarks.length} ${bookmarks.length === 1 ? 'bookmark' : 'bookmarks'}`
            }
          </p>
        </div>

        {bookmarks.length === 0 ? (
          <div className="text-center py-12">
            <Heart size={64} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">
              Your bookmarks will appear here
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {bookmarks.map((bookmark) => (
              <Link
                key={bookmark.id}
                href={`/${bookmark.section.profile.username}/${bookmark.section.id}`}
                className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
              >
                {bookmark.section.og_image_url && (
                  <div className="relative w-full h-48 bg-gray-100">
                    <Image
                      src={bookmark.section.og_image_url}
                      alt={bookmark.section.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                    {bookmark.section.title}
                  </h3>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    {bookmark.section.profile.avatar_url && (
                      <div className="relative w-6 h-6 rounded-full overflow-hidden">
                        <Image
                          src={bookmark.section.profile.avatar_url}
                          alt={bookmark.section.profile.username}
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <span>
                      {bookmark.section.profile.display_name || bookmark.section.profile.username}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
