'use client'

import { createContext, useContext, useState, ReactNode } from 'react'

interface AudioTrack {
  url: string
  title?: string
  artist?: string
  coverUrl?: string
}

interface AudioPlayerContextType {
  currentTrack: AudioTrack | null
  isPlaying: boolean
  play: (track: AudioTrack) => void
  pause: () => void
  resume: () => void
  stop: () => void
}

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(undefined)

export function useAudioPlayer() {
  const context = useContext(AudioPlayerContext)
  if (!context) {
    throw new Error('useAudioPlayer must be used within AudioPlayerProvider')
  }
  return context
}

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const [currentTrack, setCurrentTrack] = useState<AudioTrack | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)

  const play = (track: AudioTrack) => {
    setCurrentTrack(track)
    setIsPlaying(true)
  }

  const pause = () => {
    setIsPlaying(false)
  }

  const resume = () => {
    setIsPlaying(true)
  }

  const stop = () => {
    setCurrentTrack(null)
    setIsPlaying(false)
  }

  return (
    <AudioPlayerContext.Provider
      value={{
        currentTrack,
        isPlaying,
        play,
        pause,
        resume,
        stop,
      }}
    >
      {children}
    </AudioPlayerContext.Provider>
  )
}
