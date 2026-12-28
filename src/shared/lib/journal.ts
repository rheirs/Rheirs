import type { Block } from './types'

export const MAX_ENTRY_IMAGES = 4

/** Every picture in a Journal block. Used for previews, counting and file cleanup. */
export function journalImages(block: { content?: Block['content'] }): string[] {
  return (block.content?.entries || []).flatMap((entry) => (entry.images || []).map((i) => i.url)).filter(Boolean)
}
