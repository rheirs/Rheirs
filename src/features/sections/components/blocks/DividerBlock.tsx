'use client'

import type { BlockContent } from '@/shared/lib/types'

interface DividerBlockProps {
  content?: BlockContent & {
    style?: 'line' | 'dots' | 'wave'
  }
}

export default function DividerBlock({ content }: DividerBlockProps) {
  const style = content?.dividerStyle || content?.style || 'line'

  if (style === 'dots') {
    return (
      <div className="divider-block flex items-center justify-center gap-2 py-8">
        <div className="w-2 h-2 rounded-full bg-gray-400" />
        <div className="w-2 h-2 rounded-full bg-gray-400" />
        <div className="w-2 h-2 rounded-full bg-gray-400" />
      </div>
    )
  }

  if (style === 'wave') {
    return (
      <div className="divider-block py-8">
        <svg
          className="w-full h-4 text-gray-300"
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
        >
          <path
            d="M0,5 Q25,0 50,5 T100,5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>
      </div>
    )
  }

  return (
    <div className="divider-block py-8">
      <hr className="border-t border-gray-300" />
    </div>
  )
}
