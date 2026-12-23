'use client'

import { useEffect, useRef, useState } from 'react'
import { getSupabaseBrowserClient } from '@/shared/lib/supabase-browser'
import { DEFAULT_THEME, THEME_PRESETS, isHex, toTheme, type Theme } from '@/shared/lib/theme'
import { THEME_EVENT } from './ViewerTheme'

const preview = (theme: Theme) => window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: theme }))

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  return (
    <div className="flex items-center gap-2">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} colour picker`} className="h-10 w-12 cursor-pointer rounded border border-ink-line bg-transparent" />
      <input
        type="text"
        value={text}
        maxLength={7}
        aria-label={`${label} hex code`}
        onChange={(e) => {
          const next = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`
          setText(next)
          if (isHex(next)) onChange(next.toLowerCase())
        }}
        onBlur={() => setText(value)}
        className="ui-field w-28 font-mono"
      />
    </div>
  )
}

export default function ThemeEditor({ profileId }: { profileId: string }) {
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME)
  const [status, setStatus] = useState('')
  const [ready, setReady] = useState(false)
  const saved = useRef<Theme>(DEFAULT_THEME)

  useEffect(() => {
    const supabase = getSupabaseBrowserClient() as any
    supabase.from('profiles').select('theme_from, theme_to').eq('id', profileId).maybeSingle()
      .then(({ data, error }: any) => {
        if (error) return setStatus('Themes are not set up yet. Run migration 060 in Supabase.')
        const current = toTheme(data?.theme_from, data?.theme_to) || DEFAULT_THEME
        saved.current = current
        setTheme(current)
        setReady(true)
      })
    // Leaving without saving puts the saved colours back
    return () => { preview(saved.current) }
  }, [profileId])

  const change = (next: Theme) => {
    setTheme(next)
    setStatus('Not saved yet')
    preview(next)
  }

  const save = async () => {
    setStatus('Saving...')
    const { error } = await (getSupabaseBrowserClient() as any)
      .from('profiles').update({ theme_from: theme.from, theme_to: theme.to }).eq('id', profileId)
    if (error) return setStatus('Could not save the theme. Try again.')
    saved.current = theme
    setStatus('Theme saved')
  }

  return (
    <div>
      <p className="block text-sm font-medium text-gray-400 mb-1">Theme</p>
      <p className="text-xs text-gray-500 mb-3">Colours your profile and pages for everyone, and the rest of the site for you.</p>

      <div className="mb-3 h-12 rounded-lg border border-ink-line" style={{ background: `linear-gradient(90deg, ${theme.from}, ${theme.to})` }} />

      <fieldset disabled={!ready} className="space-y-3 disabled:opacity-50">
        <div className="flex flex-wrap gap-4">
          <ColorField label="First" value={theme.from} onChange={(from) => change({ ...theme, from })} />
          <ColorField label="Second" value={theme.to} onChange={(to) => change({ ...theme, to })} />
        </div>
        <div className="flex flex-wrap gap-2">
          {THEME_PRESETS.map((p) => (
            <button key={p.name} type="button" title={p.name} aria-label={p.name} onClick={() => change({ from: p.from, to: p.to })}
              className="h-9 w-9 rounded-lg border border-white/20" style={{ background: `linear-gradient(135deg, ${p.from}, ${p.to})` }} />
          ))}
        </div>
        <button type="button" onClick={save} className="ui-btn-primary ui-btn-sm">Save theme</button>
      </fieldset>
      {status && <p role="status" className="mt-2 text-xs text-gray-500">{status}</p>}
    </div>
  )
}
