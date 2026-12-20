'use client'

import Image from 'next/image'
import Link from 'next/link'

interface Creator {
  username: string
  display_name?: string | null
  bio?: string | null
  avatar_url?: string | null
  is_nsfw?: boolean
}

interface CreatorCardProps {
  creator: Creator
  className?: string
}

export default function CreatorCard({ creator, className = '' }: CreatorCardProps) {
  return (
    <Link
      href={`/${creator.username}`}
      className={`block bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden ${className}`}
    >
      <div className="p-6">
        <div className="flex items-start gap-4">
          <div className="relative w-16 h-16 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
            {creator.avatar_url ? (
              <Image
                src={creator.avatar_url}
                alt={creator.display_name || creator.username}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-gray-400">
                {(creator.display_name || creator.username).charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 truncate">
              {creator.display_name || creator.username}
            </h3>
            <p className="text-sm text-gray-600">
              @{creator.username}
            </p>
          </div>
        </div>

        {creator.bio && (
          <p className="mt-4 text-sm text-gray-700 line-clamp-2">
            {creator.bio}
          </p>
        )}
      </div>
    </Link>
  )
}
