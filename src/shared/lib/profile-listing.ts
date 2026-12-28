import type { Block } from './types'
import { getSectionImages } from './block-media'

/**
 * Listing rule (decided): a profile is listed on the Profiles page when it has
 * at least 1 public section with at least 3 items. Writing counts by length. Private
 * sections do not count, and there is no opt-in step.
 *
 * "Public section" means `sections.visible = true`.
 */
export const LISTING_MIN_SECTIONS = 1
export const LISTING_MIN_ITEMS = 3
/** This much writing counts as one item (roughly 50 to 60 English words). */
export const LISTING_CHARS_PER_ITEM = 300

/** Length of the words themselves, without markup or runs of spaces. */
const writingLength = (value?: string) =>
  (value || '').replace(/<[^>]*>|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().length

/**
 * Listing extras (decided): besides the rule above, a profile needs an avatar,
 * at least 1 label and a confirmed email.
 *
 * Rollout: no existing profile has a label yet, so enforcing this at deploy time
 * would empty the Profiles page. The extras only apply once the date in
 * NEXT_PUBLIC_LISTING_EXTRAS_FROM (ISO, e.g. 2027-01-15) has passed. While it is
 * unset or in the future, owners see a prompt on their dashboard (with the date)
 * and the listing uses the rule above only. Set the date once enough profiles
 * have added labels, and give owners at least a few weeks of notice.
 */
export function getListingExtrasStart(): Date | null {
  const raw = process.env.NEXT_PUBLIC_LISTING_EXTRAS_FROM
  if (!raw) return null
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? null : date
}

export function listingExtrasEnforced(now: Date = new Date()): boolean {
  const start = getListingExtrasStart()
  return !!start && now.getTime() >= start.getTime()
}

export interface ListingExtrasInput {
  avatar_url?: string | null
  labels?: string[] | null
  email_confirmed?: boolean | null
}

/** What a profile is still missing for the listing extras (empty = complete). */
export function missingListingExtras(profile: ListingExtrasInput): Array<'avatar' | 'label' | 'email'> {
  const missing: Array<'avatar' | 'label' | 'email'> = []
  if (!profile.avatar_url) missing.push('avatar')
  if (!profile.labels || profile.labels.length < 1) missing.push('label')
  if (!profile.email_confirmed) missing.push('email')
  return missing
}

/** True when the extras do not block listing (always true until enforcement starts). */
export function meetsListingExtras(profile: ListingExtrasInput, now: Date = new Date()): boolean {
  if (!listingExtrasEnforced(now)) return true
  return missingListingExtras(profile).length === 0
}

/**
 * Counts what a section holds: images, songs, audio, embeds, plus writing by total length.
 * Keep in step with section_item_count() in db/migrations/061_count_writing.sql.
 */
export function countSectionItems(blocks: Block[] | null | undefined): number {
  if (!Array.isArray(blocks)) return 0
  let count = 0
  let characters = 0
  for (const block of blocks) {
    const content = block?.content
    if (!content) continue
    switch (block.type) {
      case 'text':
        characters += writingLength(content.text)
        break
      case 'quote':
        characters += writingLength(content.quote)
        break
      case 'image':
        if (content.image?.url) count += 1
        break
      case 'gallery':
      case 'carousel':
        if (Array.isArray(content.images)) {
          count += content.images.filter((img) => img?.url).length
        }
        break
      case 'journal':
        for (const entry of content.entries || []) {
          characters += writingLength(entry.text)
          count += entry.images?.filter((i) => i?.url).length || 0
        }
        break
      case 'music':
        count += content.tracks?.length || 0
        break
      case 'audio':
        if (content.audioUrl) count += 1
        break
      case 'embed':
        if (content.embedUrl || content.embedHtml) count += 1
        break
      default:
        break
    }
  }
  return count + Math.floor(characters / LISTING_CHARS_PER_ITEM)
}

/** First image in a section, used as the section cover on listing cards. */
export function getSectionCover(blocks: Block[] | null | undefined): string | null {
  return getSectionImages(blocks)[0] ?? null
}

export interface ListedSection {
  id: string
  title: string
  itemCount: number
  coverUrl: string | null
  isNsfw: boolean
  updatedAt: string | null
}

/** True when the given public sections are enough to list the profile. */
export function meetsListingRule(sections: Pick<ListedSection, 'itemCount'>[]): boolean {
  return sections.filter((section) => section.itemCount >= LISTING_MIN_ITEMS).length >= LISTING_MIN_SECTIONS
}

/** Link-only/private sections are excluded before this is called; this just shapes the row. */
export function toListedSection(row: {
  id: string
  title: string
  blocks: Block[] | null
  is_nsfw?: boolean | null
  updated_at?: string | null
}): ListedSection {
  return {
    id: row.id,
    title: row.title,
    itemCount: countSectionItems(row.blocks),
    coverUrl: getSectionCover(row.blocks),
    isNsfw: !!row.is_nsfw,
    updatedAt: row.updated_at ?? null,
  }
}

export interface ListedProfile {
  username: string
  display_name: string | null
  avatar_url: string | null
  bio: string | null
  is_premium: boolean
  is_nsfw: boolean
  labels: string[]
  createdAt: string | null
  /** Most recent update across the profile's public sections. */
  lastActiveAt: string | null
  /** Public sections only (visible = true). */
  sections: ListedSection[]
}
