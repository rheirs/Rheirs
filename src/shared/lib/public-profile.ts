import { getSupabaseServerClient } from './supabase-server'

export interface PublicProfile {
  id: string
  username: string
  display_name: string | null
  bio: string | null
  avatar_url: string | null
  banner_url: string | null
  is_nsfw: boolean
  listing_status: string | null
  labels?: string[]
  created_at: string
  updated_at?: string
  user_id?: string
}

export async function getPublicProfile(username: string): Promise<{
  profile: PublicProfile
  sections: any[]
} | null> {
  const supabase = await getSupabaseServerClient()
  
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select(`
      id,
      user_id,
      username,
      display_name,
      bio,
      avatar_url,
      banner_url,
      is_nsfw,
      listing_status,
      created_at,
      updated_at
    `)
    .eq('username', username.toLowerCase())
    .maybeSingle()

  if (profileError || !profileData) {
    return null
  }

  const { data: sectionsData } = await supabase
    .from('sections')
    .select('*')
    .eq('profile_id', profileData.id)
    .eq('visible', true)
    .eq('published', true)
    .order('position')

  const sections = (sectionsData?.map(s => ({
    ...s,
    blocks: Array.isArray(s.blocks) ? s.blocks : []
  })) || [])

  return {
    profile: profileData as PublicProfile,
    sections
  }
}

export async function getProfileOnly(username: string): Promise<PublicProfile | null> {
  const supabase = await getSupabaseServerClient()
  
  const { data, error } = await supabase
    .from('profiles')
    .select(`
      id,
      user_id,
      username,
      display_name,
      bio,
      avatar_url,
      banner_url,
      is_nsfw,
      listing_status,
      created_at,
      updated_at
    `)
    .eq('username', username.toLowerCase())
    .maybeSingle()

  if (error || !data) {
    return null
  }

  return data as PublicProfile
}

export async function getPublicSections(
  profileId: string,
  includeNSFW: boolean = false
) {
  const supabase = await getSupabaseServerClient()
  
  let query = supabase
    .from('sections')
    .select('*')
    .eq('profile_id', profileId)
    .eq('visible', true)
    .eq('published', true)
    .order('position', { ascending: true })

  if (!includeNSFW) {
    query = query.eq('is_nsfw', false)
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching public sections:', error)
    return []
  }

  return data || []
}

export function isProfilePublic(profile: PublicProfile | null): boolean {
  if (!profile) return false
  
  if (profile.listing_status === 'unlisted') {
    return false
  }
  
  return true
}
