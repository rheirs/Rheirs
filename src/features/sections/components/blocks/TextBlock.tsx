'use client'

interface TextBlockProps {
  content: {
    text?: string
  }
}

export default function TextBlock({ content }: TextBlockProps) {
  const { text = '' } = content

  if (!text || text.trim() === '') {
    return null
  }

  return (
    <div className="text-block prose prose-lg max-w-none">
      <p className="whitespace-pre-wrap text-gray-800 leading-relaxed">
        {text}
      </p>
    </div>
  )
}
