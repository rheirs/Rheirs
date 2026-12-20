'use client'

import { ExternalLink } from 'lucide-react'

interface Link {
  title: string
  url: string
}

interface LinksBlockProps {
  content: {
    links?: Link[]
  }
}

export default function LinksBlock({ content }: LinksBlockProps) {
  const { links = [] } = content

  if (!links || links.length === 0) {
    return null
  }

  return (
    <div className="links-block space-y-3">
      {links.map((link, index) => (
        <a
          key={index}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg hover:border-blue-500 hover:shadow-md transition-all group"
        >
          <span className="text-gray-800 font-medium group-hover:text-blue-600 transition-colors">
            {link.title}
          </span>
          <ExternalLink 
            size={18} 
            className="text-gray-400 group-hover:text-blue-600 transition-colors" 
          />
        </a>
      ))}
    </div>
  )
}
