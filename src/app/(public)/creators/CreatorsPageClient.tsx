'use client'

import { useEffect, useState } from 'react'
import CreatorCard from '@/features/profile/components/CreatorCard'
import { Loader2 } from 'lucide-react'

interface Creator {
  id: string
  username: string
  display_name: string | null
  bio: string | null
  avatar_url: string | null
  is_nsfw: boolean
}

export default function CreatorsPageClient() {
  const [creators, setCreators] = useState<Creator[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadCreators()
  }, [])

  const loadCreators = async () => {
    try {
      const response = await fetch('/api/creators')
      if (response.ok) {
        const data = await response.json()
        setCreators(data.creators || [])
      }
    } catch (error) {
      console.error('Error loading creators:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Discover Creators
          </h1>
          <p className="text-gray-600">
            {creators.length === 0 
              ? 'No creators listed yet'
              : `Browse ${creators.length} ${creators.length === 1 ? 'creator' : 'creators'}`
            }
          </p>
        </div>

        {creators.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">
              Check back soon for featured creators
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {creators.map((creator) => (
              <CreatorCard key={creator.id} creator={creator} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
