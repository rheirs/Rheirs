/**
 * Utilities for extracting and managing asset URLs from Section blocks.
 * Used for cascade deletion when sections are removed.
 */

import { journalImages } from './journal'
import { Block, Section } from './types'

/**
 * Extracts all storage URLs from a section's blocks.
 * 
 * Scans through all block types and collects:
 * - Single image blocks
 * - Gallery/carousel images
 * - Audio cover art
 * - Audio files
 * 
 * @param section - The section to extract URLs from
 * @returns Array of unique storage URLs
 */
export function extractStorageUrls(section: Section): string[] {
  const urls: string[] = []

  if (!section.blocks || section.blocks.length === 0) {
    return urls
  }

  for (const block of section.blocks) {
    switch (block.type) {
      case 'image':
        if (block.content.image?.url) {
          urls.push(block.content.image.url)
        }
        break

      case 'gallery':
      case 'carousel':
        // Multiple images in gallery/carousel
        if (block.content.images && Array.isArray(block.content.images)) {
          for (const img of block.content.images) {
            if (img.url) {
              urls.push(img.url)
            }
          }
        }
        break

      case 'journal':
        urls.push(...journalImages(block))
        break

      case 'audio':
        if (block.content.audioUrl) {
          urls.push(block.content.audioUrl)
        }
        if (block.content.audioCoverUrl) {
          urls.push(block.content.audioCoverUrl)
        }
        break

      // Other block types (text, quote, divider, links) don't have storage assets
      default:
        break
    }
  }

  return [...new Set(urls)].filter((url) => isStorageUrl(url))
}

/**
 * Legacy function name for backwards compatibility.
 * @deprecated Use extractStorageUrls instead
 */
export function extractCloudinaryUrls(section: Section): string[] {
  return extractStorageUrls(section)
}

type LockedBlocksClient = {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }>
}

/**
 * Locked blocks (migration 057) keep their real content outside sections.blocks, so a
 * plain extractStorageUrls() would miss their files. This puts the real content back
 * into copies of the sections, for deletion and storage accounting only.
 * Needs the service-role client; without it (or before the migration) sections are
 * returned unchanged.
 */
export async function withLockedBlocks<T extends { id: string; blocks: Block[] }>(
  admin: LockedBlocksClient | null,
  sections: T[]
): Promise<T[]> {
  if (!admin || sections.length === 0) return sections

  const { data, error } = await admin.rpc('get_locked_block_contents', {
    p_section_ids: sections.map((section) => section.id),
  })
  if (error || !Array.isArray(data) || data.length === 0) return sections

  const bySection = new Map<string, Map<string, { block_type: string; content: Block['content'] }>>()
  for (const row of data as { section_id: string; block_id: string; block_type: string; content: Block['content'] }[]) {
    if (!bySection.has(row.section_id)) bySection.set(row.section_id, new Map())
    bySection.get(row.section_id)!.set(row.block_id, { block_type: row.block_type, content: row.content })
  }

  return sections.map((section) => {
    const locked = bySection.get(section.id)
    if (!locked) return section
    return {
      ...section,
      blocks: section.blocks.map((block) => {
        const real = locked.get(block.id)
        return real ? { ...block, type: real.block_type as Block['type'], content: real.content } : block
      }),
    }
  })
}

export function isCloudinaryUrl(url: string): boolean {
  try {
    return url.includes('cloudinary.com') || url.includes('res.cloudinary')
  } catch {
    return false
  }
}

export function isR2Url(url: string): boolean {
  try {
    // Check for custom R2 domain (from env var)
    const customDomain = process.env.NEXT_PUBLIC_R2_DOMAIN
    if (customDomain && url.startsWith(customDomain)) {
      return true
    }
    
    // Check for r2.dev URLs
    return url.includes('.r2.dev') || url.includes('.r2.cloudflarestorage.com')
  } catch {
    return false
  }
}

/**
 * Checks if a URL is from any supported storage provider.
 * 
 * @param url - URL to check
 * @returns true if URL is from a known storage provider
 */
export function isStorageUrl(url: string): boolean {
  return isCloudinaryUrl(url) || isR2Url(url)
}

export function extractStorageUrlsFromSections(sections: Section[]): string[] {
  const allUrls = sections.flatMap((section) => extractStorageUrls(section))
  return [...new Set(allUrls)]
}

/**
 * Legacy function name for backwards compatibility.
 * @deprecated Use extractStorageUrlsFromSections instead
 */
export function extractCloudinaryUrlsFromSections(sections: Section[]): string[] {
  return extractStorageUrlsFromSections(sections)
}
