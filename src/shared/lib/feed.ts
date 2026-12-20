import { SITE_URL } from './site-url'
import { slugify } from './slug'

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function blockContent(block: object): Record<string, unknown> {
  const content = (block as { content?: unknown }).content
  return content && typeof content === 'object' ? (content as Record<string, unknown>) : (block as Record<string, unknown>)
}

export function extractThumbnail(blocks: unknown): string | null {
  if (!Array.isArray(blocks)) {
    return null
  }

  for (const block of blocks) {
    if (!block || typeof block !== 'object') continue

    const blockType = (block as { type?: string }).type
    const content = blockContent(block)

    if (blockType === 'image') {
      if (typeof content.url === 'string' && content.url) return content.url
    }

    if (blockType === 'gallery' || blockType === 'carousel') {
      const first = Array.isArray(content.images) ? content.images[0] : null
      const url = first && typeof first === 'object' ? (first as { url?: unknown }).url : null
      if (typeof url === 'string' && url) return url
    }
  }

  return null
}

export function inferMimeType(url: string): string {
  if (!url) return 'application/octet-stream'

  const ext = url.split('.').pop()?.toLowerCase()

  const mimeTypes: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    m4a: 'audio/mp4',
    
    mp4: 'video/mp4',
    webm: 'video/webm',
  }

  return mimeTypes[ext || ''] || 'application/octet-stream'
}

export function generateSectionUrl(username: string, title: string): string {
  return `${SITE_URL}/${username}/${slugify(title)}`
}

export function formatRssDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toUTCString()
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text
  }
  return text.slice(0, maxLength - 3) + '...'
}

export function extractTextFromBlocks(blocks: unknown, maxLength: number = 200): string {
  if (!Array.isArray(blocks)) {
    return ''
  }

  const textParts: string[] = []

  for (const block of blocks) {
    if (!block || typeof block !== 'object') continue

    const blockType = (block as { type?: string }).type

    const content = blockContent(block)
    const text = typeof content.text === 'string' ? content.text : ''

    if (blockType === 'text' && text) {
      textParts.push(text)
    }

    if (blockType === 'quote' && text) {
      textParts.push(`"${text}"`)
    }

    const combined = textParts.join(' ')
    if (combined.length >= maxLength) {
      break
    }
  }

  const combined = textParts.join(' ')
  return truncateText(combined, maxLength)
}
