'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Maximize2 } from 'lucide-react'

/** A writing box that grows with the text, with a full-screen mode for long pieces. */
export default function LongTextArea({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [full, setFull] = useState(false)
  const box = useRef<HTMLTextAreaElement>(null)
  const words = value.trim() ? value.trim().split(/\s+/).length : 0

  useLayoutEffect(() => {
    const el = box.current
    if (!el || full) return
    const y = window.scrollY
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
    // Shrinking for the measurement can move the page, so put it back
    window.scrollTo(0, y)
  }, [value, full])

  useEffect(() => {
    if (!full) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [full])

  const shared = {
    value,
    placeholder,
    'aria-label': 'Text',
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value),
  }

  return (
    <div>
      <textarea ref={box} {...shared} className="ui-field min-h-[16rem] max-h-[70vh] w-full resize-y text-base leading-relaxed" />
      <div className="mt-1 flex items-center justify-between text-xs text-gray-500">
        <span>{words} words</span>
        <button type="button" onClick={() => setFull(true)} className="flex items-center gap-1.5 text-gray-400 hover:text-white">
          <Maximize2 size={13} /> Write full screen
        </button>
      </div>

      {full && createPortal(
        <div role="dialog" aria-modal="true" aria-label="Writing" onKeyDown={(e) => e.key === 'Escape' && setFull(false)} className="fixed inset-0 z-[120] flex h-[100dvh] flex-col bg-black text-white">
          <div className="flex items-center justify-between border-b border-ink-line px-4 py-3">
            <span className="text-xs text-gray-500">{words} words</span>
            <button type="button" onClick={() => setFull(false)} className="ui-btn-primary ui-btn-sm">Done</button>
          </div>
          <textarea autoFocus {...shared} className="mx-auto w-full max-w-3xl flex-1 resize-none bg-transparent px-5 py-6 text-lg leading-8 text-gray-100 outline-none" />
        </div>,
        document.body
      )}
    </div>
  )
}
