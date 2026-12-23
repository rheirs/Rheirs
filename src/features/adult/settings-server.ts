import { getSupabaseServerClient } from '@/shared/lib/supabase-server'

export type AdultAccess = 'signed-out' | 'off' | 'allowed'

/** Server-side check for the adult view. Fails closed (including before migration 059). */
export async function getAdultAccess(): Promise<AdultAccess> {
  const supabase = await getSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 'signed-out'

  const { data } = await supabase
    .from('account_settings')
    .select('adult_content_enabled, age_confirmed_at')
    .eq('user_id', user.id)
    .maybeSingle()

  return data?.adult_content_enabled && data.age_confirmed_at ? 'allowed' : 'off'
}
