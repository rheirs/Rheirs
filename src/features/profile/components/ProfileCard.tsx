'use client'

import Image from 'next/image'
import Link from 'next/link'

interface Profile {
  username: string
  display_name?: string | null
  bio?: string | null
  avatar_url?: string | null
  banner_url?: string | null
}

interface ProfileCardProps {
  profile: Profile
  sectionsCount?: number
  className?: string
}

export default function ProfileCard({
  profile,
  sectionsCount,
  className = '',
}: ProfileCardProps) {
  return (
    <div className={`profile-card bg-white rounded-xl shadow-lg overflow-hidden ${className}`}>
      {profile.banner_url && (
        <div className="relative w-full h-32 bg-gradient-to-r from-blue-500 to-purple-600">
          <Image
            src={profile.banner_url}
            alt="Profile banner"
            fill
            className="object-cover"
          />
        </div>
      )}

      <div className="p-6">
        <div className="flex items-start gap-4">
          <div className="relative w-20 h-20 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
            {profile.avatar_url ? (
              <Image
                src={profile.avatar_url}
                alt={profile.display_name || profile.username}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-gray-400">
                {(profile.display_name || profile.username).charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-bold text-gray-900 truncate">
              {profile.display_name || profile.username}
            </h3>
            <Link
              href={`/${profile.username}`}
              className="text-sm text-gray-600 hover:text-blue-600 transition-colors"
            >
              @{profile.username}
            </Link>
          </div>
        </div>

        {profile.bio && (
          <p className="mt-4 text-gray-700 leading-relaxed">
            {profile.bio}
          </p>
        )}

        {typeof sectionsCount === 'number' && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{sectionsCount}</div>
              <div className="text-sm text-gray-600">
                {sectionsCount === 1 ? 'Section' : 'Sections'}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
