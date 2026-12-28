import { journalImages } from './journal'
/**
 * One place that knows where each block type keeps its images.
 * Blocks come from JSON, so every field is treated as optional.
 */

type AnyBlock = { type?: string; content?: any; [key: string]: any } | null | undefined

/** Image URLs held by one image, gallery or carousel block. */
function blockImageUrls(block: AnyBlock): string[] {
  if (!block) return []
  const content: any = block.content ?? block
  let urls: unknown[] = []
  if (block.type === 'image') {
    // content.url is the older shape
    urls = [content.image?.url || content.url]
  } else if ((block.type === 'gallery' || block.type === 'carousel') && Array.isArray(content.images)) {
    urls = content.images.map((img: any) => (typeof img === 'string' ? img : img?.url))
  } else if (block.type === 'journal') {
    urls = journalImages(block as any)
  }
  return urls.filter((url): url is string => typeof url === 'string' && url !== '')
}

/** Every image in a section, in page order. */
export function getSectionImages(blocks: unknown): string[] {
  return Array.isArray(blocks) ? blocks.flatMap((block) => blockImageUrls(block)) : []
}

/**
 * Picture that represents a section on cards and share images: gallery first,
 * then carousel, single image and audio cover.
 */
export function getPreviewImage(
  blocks: unknown,
  accept: (url: string) => boolean = () => true
): string | null {
  if (!Array.isArray(blocks)) return null
  for (const type of ['gallery', 'carousel', 'image']) {
    const found = blocks
      .filter((block) => block?.type === type)
      .flatMap((block) => blockImageUrls(block))
      .find(accept)
    if (found) return found
  }
  const cover = blocks.find((block) => block?.type === 'audio' && block.content?.audioCoverUrl)
    ?.content.audioCoverUrl
  return cover && accept(cover) ? cover : null
}
