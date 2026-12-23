import { getSupabaseServerClient } from '@/shared/lib/supabase-server'
import { redirect } from 'next/navigation'
import BookmarksPageClient from './BookmarksPageClient'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'My Bookmarks - Rheirs',
  description: 'Your saved pages',
}

// Force dynamic rendering to prevent SSR caching issues
export const dynamic = 'force-dynamic'

export default async function BookmarksPage() {
  const supabase = await getSupabaseServerClient()

  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  // Fetch bookmarks. Note: sections.profile_id references profiles.id (not profiles.user_id).
  // withUpdates adds the columns from migration 059; without it the page still works.
  const load = (withUpdates: boolean) =>
    supabase
      .from('bookmarks')
      .select(`
        id,
        created_at,
        section_id,
        ${withUpdates ? 'last_seen_at, muted,' : ''}
        sections!inner(
          id,
          title,
          blocks,
          is_nsfw,
          created_at,
          updated_at,
          ${withUpdates ? 'items_added_at, visible,' : ''}
          profile_id,
          profiles:profile_id(
            username,
            display_name,
            avatar_url
          )
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      // Higher than the old 20 so the navbar count and the markers agree
      .limit(200)

  let { data: bookmarks, error } = await load(true)
  if (error) ({ data: bookmarks, error } = await load(false))

  if (error) {
    console.error('Error fetching bookmarks:', error)
    // Return empty array if there's an error instead of crashing
    return <BookmarksPageClient initialBookmarks={[]} />
  }

  return <BookmarksPageClient initialBookmarks={bookmarks as any || []} />
}
