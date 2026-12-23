'use client'

import { useEffect, useState } from 'react'
import { BellOff } from 'lucide-react'
import { getSupabaseClient } from '@/shared/lib/supabase'
import { useToast } from '@/shared/components/Toast'

/** How long the switch stays on, so it cannot be forgotten and silence a page for good. */
const QUIET_MS = 60 * 60 * 1000

/**
 * Owner switch: "minor update, don't notify". Saved on its own, ahead of any
 * autosave, and read by the database trigger from migration 059.
 */
export default function MinorUpdateToggle({ sectionId }: { sectionId: string }) {
  const [until, setUntil] = useState<number | null>(null)
  const [available, setAvailable] = useState(false)
  const [saving, setSaving] = useState(false)
  const { addToast } = useToast()

  useEffect(() => {
    let cancelled = false
    ;(getSupabaseClient() as any)
      .from('sections')
      .select('quiet_until')
      .eq('id', sectionId)
      .maybeSingle()
      .then(({ data, error }: { data: { quiet_until: string | null } | null; error: unknown }) => {
        if (cancelled || error || !data) return
        setAvailable(true)
        const t = data.quiet_until ? Date.parse(data.quiet_until) : 0
        setUntil(t > Date.now() ? t : null)
      })
    return () => {
      cancelled = true
    }
  }, [sectionId])

  // Switch itself off on screen when the hour runs out
  useEffect(() => {
    if (!until) return
    const timer = setTimeout(() => setUntil(null), Math.max(until - Date.now(), 0))
    return () => clearTimeout(timer)
  }, [until])

  if (!available) return null

  const toggle = async (on: boolean) => {
    const next = on ? Date.now() + QUIET_MS : null
    setSaving(true)
    const { error } = await (getSupabaseClient() as any)
      .from('sections')
      .update({ quiet_until: next ? new Date(next).toISOString() : null })
      .eq('id', sectionId)
    setSaving(false)
    if (error) addToast('error', 'Failed to change the notification setting')
    else setUntil(next)
  }

  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-800 bg-gray-900/40 p-3">
      <input
        type="checkbox"
        checked={!!until}
        disabled={saving}
        onChange={(e) => toggle(e.target.checked)}
        className="mt-1"
      />
      <span className="text-sm">
        <span className="flex items-center gap-1.5 text-gray-200">
          <BellOff size={14} aria-hidden="true" />
          Minor update, don&apos;t notify
        </span>
        <span className="text-gray-500">
          {until
            ? `On until ${new Date(until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. Items you add won't be flagged to followers.`
            : 'Turn on before adding items you do not want flagged to followers.'}
        </span>
      </span>
    </label>
  )
}
