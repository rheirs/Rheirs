'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getSupabaseClient } from '@/shared/lib/supabase'
import { disableNSFW, enableNSFW, setAgeVerified } from '@/shared/lib/nsfw-preferences'
import SettingsCard, { FormError } from './SettingsCard'

export default function AdultContentSection() {
  const [loaded, setLoaded] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [confirmedAt, setConfirmedAt] = useState<string | null>(null)
  const [ageChecked, setAgeChecked] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    // RLS returns only the signed-in user's row
    const { data, error: loadError } = await (getSupabaseClient() as any)
      .from('account_settings')
      .select('adult_content_enabled, age_confirmed_at')
      .maybeSingle()
    if (loadError) {
      setError('This setting is not available right now.')
      return
    }
    setEnabled(!!data?.adult_content_enabled)
    setConfirmedAt(data?.age_confirmed_at ?? null)
    setLoaded(true)
  }

  useEffect(() => {
    load()
  }, [])

  const save = async (next: boolean) => {
    setSaving(true)
    setError('')
    const { error: saveError } = await (getSupabaseClient() as any).rpc('set_adult_content', {
      p_enabled: next,
      p_confirm_age: ageChecked,
    })
    setSaving(false)
    if (saveError) {
      setError('Could not save. Please try again.')
      return
    }
    // Keep this browser's gates on direct page links in step with the account
    if (next) {
      setAgeVerified()
      enableNSFW()
    } else {
      disableNSFW()
    }
    await load()
  }

  return (
    <div id="adult-content" className="scroll-mt-24">
      <SettingsCard
        title="Adult content"
        description="Adult pages are left out of Profiles and search. Turn this on to get a separate adult view."
      >
        <FormError message={error} />
        {loaded && (
          <div className="space-y-4">
            {!confirmedAt && !enabled && (
              <label className="flex items-start gap-3 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={ageChecked}
                  onChange={(e) => setAgeChecked(e.target.checked)}
                  className="mt-1"
                />
                I confirm that I am at least 18, or the age of majority where I live if that is higher.
              </label>
            )}
            {confirmedAt && (
              <p className="text-sm text-gray-500">
                Age confirmed on {new Date(confirmedAt).toLocaleDateString()}.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={saving || (!enabled && !confirmedAt && !ageChecked)}
                onClick={() => save(!enabled)}
                className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black hover:bg-gray-200 disabled:opacity-50"
              >
                {enabled ? 'Turn off adult content' : 'Turn on adult content'}
              </button>
              {enabled && (
                <Link href="/creators/view/adult" className="text-sm text-gray-300 underline underline-offset-4 hover:text-white">
                  Open the adult view
                </Link>
              )}
            </div>
          </div>
        )}
      </SettingsCard>
    </div>
  )
}
