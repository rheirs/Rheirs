'use client'

import { Quote } from 'lucide-react'

interface QuoteBlockProps {
  content: {
    text?: string
    author?: string
  }
}

export default function QuoteBlock({ content }: QuoteBlockProps) {
  const { text, author } = content

  if (!text || text.trim() === '') {
    return null
  }

  return (
    <blockquote className="quote-block relative pl-6 py-4 border-l-4 border-blue-500 bg-gray-50 rounded-r-lg">
      <Quote className="absolute top-4 left-2 text-blue-500 opacity-20" size={24} />
      <p className="text-lg text-gray-800 italic leading-relaxed">
        {text}
      </p>
      {author && (
        <footer className="mt-2 text-sm text-gray-600">
          — {author}
        </footer>
      )}
    </blockquote>
  )
}
