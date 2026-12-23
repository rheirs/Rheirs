'use client'

import { Heart } from 'lucide-react'
import { useBookmark } from '@/shared/hooks/useBookmark'

interface BookmarkButtonProps {
  sectionId: string
  initialBookmarked?: boolean
  className?: string
}

export default function BookmarkButton({
  sectionId,
  initialBookmarked = false,
  className = '',
}: BookmarkButtonProps) {
  const { isBookmarked, isLoading, toggleBookmark } = useBookmark(sectionId, initialBookmarked)

  return (
    <button
      onClick={toggleBookmark}
      disabled={isLoading}
      className={`inline-flex items-center gap-2 transition-colors disabled:opacity-50 ${
        isBookmarked ? 'text-red-600 hover:text-red-700' : 'text-gray-600 hover:text-red-600'
      } ${className}`}
      title={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
    >
      <Heart size={20} className={isBookmarked ? 'fill-current' : ''} />
      <span className="text-sm">{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
    </button>
  )
}
