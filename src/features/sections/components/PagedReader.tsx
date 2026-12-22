'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react'
import { sanitizeUrl } from '@/shared/lib/sanitize'
import Lightbox from '@/shared/components/Lightbox'

export interface ReaderImage {
  url: string
  caption?: string
  alt?: string
}

interface Props {
  images: ReaderImage[]
  /** 'single' shows one image at a time, 'spread' shows two side by side. */
  mode: 'single' | 'spread'
  rtl: boolean
}

const SWIPE_DISTANCE = 50

/** Groups image indexes into what is shown together. In a spread the first image stands alone as the cover. */
function buildUnits(count: number, spread: boolean): number[][] {
  if (!spread) return Array.from({ length: count }, (_, i) => [i])
  const units: number[][] = count > 0 ? [[0]] : []
  for (let i = 1; i < count; i += 2) {
    units.push(i + 1 < count ? [i, i + 1] : [i])
  }
  return units
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

export default function PagedReader({ images, mode, rtl }: Props) {
  // The image index is the anchor, so switching Single <-> Spread keeps your place.
  const [anchor, setAnchor] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const touchStartX = useRef<number | null>(null)

  const units = useMemo(() => buildUnits(images.length, mode === 'spread'), [images.length, mode])
  const unitIndex = Math.max(0, units.findIndex((unit) => unit.includes(anchor)))
  const unit = units[unitIndex] ?? []

  const goTo = useCallback(
    (target: number) => {
      if (target < 0 || target >= units.length) return
      setAnchor(units[target][0])
    },
    [units]
  )

  const forward = useCallback(() => goTo(unitIndex + 1), [goTo, unitIndex])
  const back = useCallback(() => goTo(unitIndex - 1), [goTo, unitIndex])

  // Left/right arrows follow the reading direction
  const onLeft = rtl ? forward : back
  const onRight = rtl ? back : forward

  useEffect(() => {
    if (lightboxOpen) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || isTypingTarget(event.target)) return
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        onLeft()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        onRight()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [lightboxOpen, onLeft, onRight])

  // Load the next page ahead of time so turning it is instant
  useEffect(() => {
    const next = units[unitIndex + 1]
    if (!next) return
    next.forEach((index) => {
      const preload = new Image()
      preload.src = sanitizeUrl(images[index].url)
    })
  }, [images, units, unitIndex])

  const onTouchStart = (event: React.TouchEvent) => {
    touchStartX.current = event.touches[0].clientX
  }

  const onTouchEnd = (event: React.TouchEvent) => {
    if (touchStartX.current === null) return
    const distance = event.changedTouches[0].clientX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(distance) < SWIPE_DISTANCE) return
    // Swiping right shows what is to the left of the current page
    if (distance > 0) onLeft()
    else onRight()
  }

  if (images.length === 0) return null

  // In right-to-left reading the first page of a spread sits on the right
  const visible = rtl && unit.length > 1 ? [...unit].reverse() : unit
  const atLeftEnd = rtl ? unitIndex >= units.length - 1 : unitIndex <= 0
  const atRightEnd = rtl ? unitIndex <= 0 : unitIndex >= units.length - 1
  const pageLabel =
    unit.length > 1 ? `${unit[0] + 1}–${unit[unit.length - 1] + 1}` : `${(unit[0] ?? 0) + 1}`

  return (
    <div>
      <div className="relative select-none" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="flex items-start justify-center gap-2" aria-live="polite">
          {visible.map((index) => (
            <img
              key={images[index].url}
              src={sanitizeUrl(images[index].url)}
              alt={images[index].alt || images[index].caption || `Page ${index + 1}`}
              draggable={false}
              className="min-w-0 flex-1 basis-0 border border-gray-800 object-contain max-h-[calc(100vh-11rem)]"
            />
          ))}
        </div>

        {/* Click zones: the outer thirds turn the page */}
        <button
          type="button"
          aria-label={rtl ? 'Next page' : 'Previous page'}
          disabled={atLeftEnd}
          onClick={onLeft}
          className="absolute inset-y-0 left-0 w-1/3 cursor-w-resize disabled:cursor-default focus-visible:outline-none"
        />
        <button
          type="button"
          aria-label={rtl ? 'Previous page' : 'Next page'}
          disabled={atRightEnd}
          onClick={onRight}
          className="absolute inset-y-0 right-0 w-1/3 cursor-e-resize disabled:cursor-default focus-visible:outline-none"
        />
      </div>

      <div className="mt-3 flex items-center justify-center gap-3">
        <button type="button" className="ui-btn-secondary ui-btn-sm" disabled={atLeftEnd} onClick={onLeft} aria-label="Turn page left">
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <span className="min-w-[6rem] text-center text-sm text-gray-400">
          {pageLabel} / {images.length}
        </span>
        <button type="button" className="ui-btn-secondary ui-btn-sm" disabled={atRightEnd} onClick={onRight} aria-label="Turn page right">
          <ChevronRight size={16} aria-hidden="true" />
        </button>
        <button type="button" className="ui-btn-ghost ui-btn-sm" onClick={() => setLightboxOpen(true)} aria-label="View full size">
          <Maximize2 size={14} aria-hidden="true" />
        </button>
      </div>

      {lightboxOpen && <Lightbox images={images} initialIndex={unit[0] ?? 0} onClose={() => setLightboxOpen(false)} />}
    </div>
  )
}
