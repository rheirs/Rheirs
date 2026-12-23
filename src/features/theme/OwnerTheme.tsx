import { getSupabaseClient } from '@/shared/lib/supabase'
import { DEFAULT_THEME, themeCss, toTheme } from '@/shared/lib/theme'

/**
 * Server-rendered colours of whoever owns the page, so there is no flash.
 * The doubled :root outranks the visitor's own theme while this page is open.
 */
export default async function OwnerTheme({ profileId }: { profileId: string }) {
  const { data } = await (getSupabaseClient() as any)
    .from('profiles').select('theme_from, theme_to').eq('id', profileId).maybeSingle()
  const theme = toTheme(data?.theme_from, data?.theme_to) || DEFAULT_THEME
  return <style dangerouslySetInnerHTML={{ __html: themeCss(theme, ':root:root') }} />
}
