import { getSupabaseServerClient } from './supabase-server'

export interface ListedProfile {
  id: string
  username: string
  display_name: string | null
  bio: string | null
  avatar_url: string | null
  is_nsfw: boolean
  labels?: string[]
  created_at: string
}

export async function getListedProfiles(options: {
  limit?: number
  offset?: number
  includeNSFW?: boolean
  label?: string
} = {}): Promise<ListedProfile[]> {
  const {
    limit = 20,
    offset = 0,
    includeNSFW = false,
    label,
  } = options

  const supabase = await getSupabaseServerClient()
  
  let query = supabase
    .from('profiles')
    .select(`
      id,
      username,
      display_name,
      bio,
      avatar_url,
      is_nsfw,
      created_at
    `)
    .eq('listing_status', 'listed')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (!includeNSFW) {
    query = query.eq('is_nsfw', false)
  }

  if (label) {
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching listed profiles:', error)
    return []
  }

  return (data as ListedProfile[]) || []
}

export const fetchListedProfiles = getListedProfiles

export async function getListedProfilesCount(includeNSFW: boolean = false): Promise<number> {
  const supabase = await getSupabaseServerClient()
  
  let query = supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('listing_status', 'listed')

  if (!includeNSFW) {
    query = query.eq('is_nsfw', false)
  }

  const { count, error } = await query

  if (error) {
    console.error('Error counting listed profiles:', error)
    return 0
  }

  return count || 0
}

export async function isUserListed(userId: string): Promise<boolean> {
  const supabase = await getSupabaseServerClient()
  
  const { data, error } = await supabase
    .from('profiles')
    .select('listing_status')
    .eq('user_id', userId)
    .maybeSingle()

  if (error || !data) {
    return false
  }

  return data.listing_status === 'listed'
}
