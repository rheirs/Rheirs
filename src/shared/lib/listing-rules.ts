import type { Profile } from './types'

export type ListingStatus = 'listed' | 'unlisted' | null

export interface ListedProfile extends Omit<Profile, 'listing_status'> {
  listing_status: ListingStatus
  labels?: string[]
}

export function meetsListingRule(profile: ListedProfile): boolean {
  return profile.listing_status === 'listed'
}
