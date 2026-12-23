'use client'

import { useEffect, useState } from 'react'
import { getSupabaseBrowserClient } from '@/shared/lib/supabase-browser'
import { DEFAULT_THEME, themeCss, toTheme, type Theme } from '@/shared/lib/theme'

export const THEME_EVENT = 'rheirs-theme'
const CACHE_KEY = 'rheirs-theme'

/** The signed-in person's own colours, used everywhere except other people's pages. */
export default function ViewerTheme() {
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME)

  useEffect(() => {
    const supabase = getSupabaseBrowserClient() as any

    const apply = (next: Theme) => {
      setTheme(next)
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(next)) } catch {}
    }

    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
      const valid = toTheme(cached?.from, cached?.to)
      if (valid) setTheme(valid)
    } catch {}

    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return apply(DEFAULT_THEME)
      const { data, error } = await supabase
        .from('profiles').select('theme_from, theme_to').eq('user_id', session.user.id).maybeSingle()
      if (!error) apply(toTheme(data?.theme_from, data?.theme_to) || DEFAULT_THEME)
    }
    load()

    // Deferred: calling Supabase inside its own auth callback can deadlock
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => setTimeout(load, 0))
    const onChange = (e: Event) => apply((e as CustomEvent<Theme>).detail)
    window.addEventListener(THEME_EVENT, onChange)
    return () => {
      subscription.unsubscribe()
      window.removeEventListener(THEME_EVENT, onChange)
    }
  }, [])

  return <style dangerouslySetInnerHTML={{ __html: themeCss(theme) }} />
}
