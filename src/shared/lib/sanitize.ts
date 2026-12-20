/**
 * Content Sanitization Utilities
 *
 * Sanitizes user-generated content to prevent XSS attacks.
 */

export function sanitizeHtml(html: string): string {
  const div = document.createElement('div')
  div.textContent = html
  return div.innerHTML
}

export function stripHtml(html: string): string {
  const div = document.createElement('div')
  div.innerHTML = html
  return div.textContent || div.innerText || ''
}

/** Sanitizes a URL to prevent javascript: and data: schemes. */
export function sanitizeUrl(url: string): string {
  if (!url) return ''
  
  const trimmed = url.trim().toLowerCase()
  
  if (
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('vbscript:')
  ) {
    return ''
  }
  
  return url.trim()
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text
  }
  return text.slice(0, maxLength - 3) + '...'
}
