'use client'

import type { Block, BlockContent } from '@/shared/lib/types'

interface EmbedBlockProps {
  content?: BlockContent & {
    url?: string
    provider?: string
    title?: string
  }
  block?: Block
  isEditing?: boolean
}

export default function EmbedBlock({ content, block }: EmbedBlockProps) {
  const resolved = (content ?? block?.content ?? {}) as BlockContent & {
    url?: string
    provider?: string
    title?: string
  }
  const { embedUrl, provider, title } = resolved

  if (!embedUrl) {
    return null
  }

  return (
    <div className="embed-block">
      <div className="relative w-full overflow-hidden rounded-lg bg-gray-100" style={{ paddingBottom: '56.25%' }}>
        <iframe
          src={embedUrl}
          title={title || `${provider || 'Embedded'} content`}
          className="absolute top-0 left-0 w-full h-full"
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
        />
      </div>
      {title && (
        <p className="mt-2 text-sm text-gray-600">
          {title}
        </p>
      )}
    </div>
  )
}
