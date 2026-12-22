'use client'

import { useCallback, useEffect, useState } from 'react'

export type ReadingMode = 'scroll' | 'single' | 'spread'

interface ReadingLayout {
  mode: ReadingMode
  rtl: boolean
}

const STORAGE_KEY = 'rheirs_reading_layout'
const DEFAULT_LAYOUT: ReadingLayout = { mode: 'scroll', rtl: false }

function isMode(value: unknown): value is ReadingMode {
  return value === 'scroll' || value === 'single' || value === 'spread'
}

/**
 * The visitor's reading layout for pages with several images (comics, photo sets).
 * Kept in this browser only: it is a viewing preference, not account data.
 * Storage can be empty or blocked, so every access is wrapped and falls back to Scroll.
 */
export function useReadingLayout() {
  const [layout, setLayout] = useState<ReadingLayout>(DEFAULT_LAYOUT)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (isMode(parsed?.mode)) {
        setLayout({ mode: parsed.mode, rtl: parsed.rtl === true })
      }
    } catch {
      // Blocked or corrupt storage: keep the default
    }
  }, [])

  const update = useCallback((patch: Partial<ReadingLayout>) => {
    setLayout((current) => {
      const next = { ...current, ...patch }
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Not saved, still applies for this visit
      }
      return next
    })
  }, [])

  return {
    mode: layout.mode,
    rtl: layout.rtl,
    setMode: (mode: ReadingMode) => update({ mode }),
    setRtl: (rtl: boolean) => update({ rtl }),
  }
}

/** True when the viewport is wide enough for a two-page spread. */
export function useIsWide(minWidth = 768) {
  const [wide, setWide] = useState(false)

  useEffect(() => {
    const query = window.matchMedia(`(min-width: ${minWidth}px)`)
    const sync = () => setWide(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [minWidth])

  return wide
}
