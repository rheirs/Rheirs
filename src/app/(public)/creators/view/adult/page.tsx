import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { getSupabaseClient } from '@/shared/lib/supabase'
import { fetchListedProfiles } from '@/shared/lib/listed-profiles'
import { getAdultAccess } from '@/features/adult/settings-server'
import CreatorsPageClient from '../../CreatorsPageClient'

// Per account, so never cached
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Adult profiles - Rheirs',
  robots: { index: false, follow: false },
}

export default async function AdultCreatorsPage() {
  const access = await getAdultAccess()
  if (access === 'signed-out') redirect('/login')

  if (access !== 'allowed') {
    return (
      <div className="min-h-screen bg-black px-6 py-24 text-center">
        <h1 className="mb-3 text-3xl font-serif font-semibold text-white">Adult content is off</h1>
        <p className="mb-6 text-gray-400">Turn it on and confirm your age in your account settings.</p>
        <Link
          href="/dashboard/settings#adult-content"
          className="inline-block rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-black hover:bg-gray-200"
        >
          Open settings
        </Link>
      </div>
    )
  }

  // Only reached after the account check above
  const creators = await fetchListedProfiles(getSupabaseClient(), { adult: true })
  return <CreatorsPageClient creators={creators} adult />
}
