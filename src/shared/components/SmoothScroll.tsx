'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

/**
 * Smooth scroll provider using Lenis.
 * Only enabled on public profile pages (desktop only).
 *
 * NOTE: the cleanup MUST be returned from the effect itself. Previously it was
 * returned from inside the dynamic import's .then(), so React never called it:
 * every route change leaked another Lenis instance + requestAnimationFrame loop,
 * which made the app slower the longer you navigated.
 */
const APP_PREFIXES = ['/dashboard', '/admin', '/login', '/signup', '/premium', '/embed']

export default function SmoothScroll() {
  const pathname = usePathname()

  useEffect(() => {
    const isPublicProfile =
      pathname !== '/' && !APP_PREFIXES.some((p) => pathname.startsWith(p))
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
    const isDesktop = !isMobile && window.innerWidth >= 1024
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!isPublicProfile || !isDesktop || reduceMotion) return

    // Route changed: reset position immediately (no animated scroll-to-top)
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })

    let cancelled = false
    let rafId = 0
    let destroy: (() => void) | null = null

    import('@studio-freight/lenis').then(({ default: Lenis }) => {
      if (cancelled) return
      // lerp controls how far the page glides after you stop scrolling.
      // 0.05 was very floaty; 0.12 is close to a normal wheel with a light ease.
      // (When lerp is set, Lenis ignores duration/easing, so they are removed.)
      const lenis = new Lenis({
        lerp: 0.12,
        orientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 1,
        infinite: false,
      })
      document.documentElement.classList.add('lenis', 'lenis-smooth')

      const raf = (time: number) => {
        lenis.raf(time)
        rafId = requestAnimationFrame(raf)
      }
      rafId = requestAnimationFrame(raf)

      destroy = () => {
        cancelAnimationFrame(rafId)
        lenis.destroy()
        document.documentElement.classList.remove('lenis', 'lenis-smooth')
      }
    })

    return () => {
      cancelled = true
      destroy?.()
    }
  }, [pathname])

  return null
}
