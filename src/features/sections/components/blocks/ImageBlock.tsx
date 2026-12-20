'use client'

import Image from 'next/image'
import { useState } from 'react'
import type { BlockContent } from '@/shared/lib/types'

interface ImageBlockProps {
  content: BlockContent & {
    url?: string
    caption?: string
    alt?: string
  }
}

export default function ImageBlock({ content }: ImageBlockProps) {
  const url = content.image?.url || content.url
  const caption = content.image?.caption || content.caption
  const alt = content.image?.alt || content.alt
  const [isLoading, setIsLoading] = useState(true)

  if (!url) {
    return null
  }

  return (
    <figure className="image-block">
      <div className="relative w-full overflow-hidden rounded-lg bg-gray-100">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-pulse text-gray-400">Loading...</div>
          </div>
        )}
        <Image
          src={url}
          alt={alt || caption || 'Image'}
          width={1200}
          height={800}
          className="w-full h-auto object-contain"
          onLoad={() => setIsLoading(false)}
          priority={false}
        />
      </div>
      {caption && (
        <figcaption className="mt-2 text-sm text-gray-600 text-center">
          {caption}
        </figcaption>
      )}
    </figure>
  )
}
