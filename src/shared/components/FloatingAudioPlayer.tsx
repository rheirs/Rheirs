'use client'

import { useAudioPlayer } from '@/shared/contexts/AudioPlayerContext'
import { Play, Pause, X } from 'lucide-react'
import Image from 'next/image'

export default function FloatingAudioPlayer() {
  const { currentTrack, isPlaying, pause, resume, stop } = useAudioPlayer()

  if (!currentTrack) {
    return null
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-40">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center gap-4">
          {currentTrack.coverUrl && (
            <div className="relative w-12 h-12 rounded overflow-hidden bg-gray-200 flex-shrink-0">
              <Image
                src={currentTrack.coverUrl}
                alt={currentTrack.title || 'Now playing'}
                fill
                className="object-cover"
              />
            </div>
          )}

          <div className="flex-1 min-w-0">
            {currentTrack.title && (
              <div className="font-semibold text-gray-900 truncate">
                {currentTrack.title}
              </div>
            )}
            {currentTrack.artist && (
              <div className="text-sm text-gray-600 truncate">
                {currentTrack.artist}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={isPlaying ? pause : resume}
              className="w-10 h-10 flex items-center justify-center bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors"
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
            </button>

            <button
              onClick={stop}
              className="w-10 h-10 flex items-center justify-center text-gray-600 hover:text-gray-900 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
