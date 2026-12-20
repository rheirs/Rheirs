import { redirect } from 'next/navigation'
import { getSupabaseServerClient } from './supabase-server'

/**
 * Checks if a username exists and returns profile data.
 * Redirects to 404 if username doesn't exist.
 */
export async function validateUsernameOrRedirect(username: string) {
  const supabase = await getSupabaseServerClient()
  
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, bio, is_nsfw, listing_status')
    .eq('username', username.toLowerCase())
    .maybeSingle()

  if (error || !profile) {
    redirect('/404')
  }

  return profile
}

/**
 * Normalizes username in URL (lowercase, trim).
 * Redirects if URL doesn't match canonical form.
 */
export function normalizeUsernameInUrl(username: string) {
  const normalized = username.toLowerCase().trim()
  
  if (username !== normalized) {
    redirect(`/${normalized}`)
  }
  
  return normalized
}

/**
 * Resolves an old username to the current one after a rename.
 * Returns null when there is no rename record, which callers treat as a 404.
 * Rename tracking is not implemented yet, so this currently always returns null.
 */
export async function resolveRenamedUsername(_username: string): Promise<string | null> {
  return null
}
