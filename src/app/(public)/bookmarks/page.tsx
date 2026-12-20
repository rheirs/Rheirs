import { getSupabaseServerClient } from '@/shared/lib/supabase-server'
import { redirect } from 'next/navigation'
import BookmarksPageClient from './BookmarksPageClient'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'My Bookmarks - Rheirs',
  description: 'Your saved sections',
}

// Force dynamic rendering to prevent SSR caching issues
export const dynamic = 'force-dynamic'

export default async function BookmarksPage() {
  const supabase = await getSupabaseServerClient()

  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  return <BookmarksPageClient />
}
