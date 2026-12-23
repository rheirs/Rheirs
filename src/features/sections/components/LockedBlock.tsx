'use client'

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { Lock } from 'lucide-react'
import { Block } from '@/shared/lib/types'
import { forgetCode, getSavedCode, saveCode } from '@/shared/lib/unlock-codes'

interface Props {
  sectionId: string
  block: Block
  /** A code that just opened another block on this page; tried once here too. */
  suggestedCode?: string | null
  onUnlocked: (block: Pick<Block, 'id' | 'type' | 'content'>, code: string) => void
}

type Outcome = 'ok' | 'wrong' | 'limited' | 'failed'

/**
 * What a visitor sees in place of a locked block (migration 057): a code field.
 * The block's content is not on the page at all until the server accepts the code.
 * A code that worked is remembered in this browser, so a return visit opens the
 * block again by itself.
 */
export default function LockedBlock({ sectionId, block, suggestedCode, onUnlocked }: Props) {
  const [code, setCode] = useState('')
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const triedCodes = useRef<Set<string>>(new Set())
  const done = useRef(false)

  const attempt = useCallback(
    async (value: string): Promise<Outcome> => {
      try {
        const response = await fetch('/api/blocks/unlock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sectionId, blockId: block.id, code: value }),
        })

        if (response.ok) {
          const data = await response.json()
          if (data?.block && !done.current) {
            done.current = true
            saveCode(sectionId, block.id, value)
            onUnlocked(data.block, value)
          }
          return 'ok'
        }
        if (response.status === 401) return 'wrong'
        if (response.status === 429) return 'limited'
        return 'failed'
      } catch {
        return 'failed'
      }
    },
    [sectionId, block.id, onUnlocked]
  )

  // Return visit: try the code this browser remembers
  useEffect(() => {
    const saved = getSavedCode(sectionId, block.id)
    if (!saved) return
    triedCodes.current.add(saved)
    setChecking(true)
    attempt(saved).then((outcome) => {
      if (outcome === 'wrong') forgetCode(sectionId, block.id) // the creator changed the code
      setChecking(false)
    })
  }, [sectionId, block.id, attempt])

  // The same code often opens several blocks on a page, so try it once on this one
  useEffect(() => {
    if (!suggestedCode || triedCodes.current.has(suggestedCode) || done.current) return
    triedCodes.current.add(suggestedCode)
    attempt(suggestedCode)
  }, [suggestedCode, attempt])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const value = code.trim()
    if (!value || checking) return

    setChecking(true)
    setMessage(null)
    const outcome = await attempt(value)
    setChecking(false)

    if (outcome === 'wrong') setMessage('That code is not right. Check it and try again.')
    else if (outcome === 'limited') setMessage('Too many wrong codes. Please wait a few minutes and try again.')
    else if (outcome === 'failed') setMessage('Could not check the code right now. Please try again.')
  }

  const hint = block.lock?.label

  return (
    <form onSubmit={submit} className="ui-card flex flex-col items-center gap-3 px-6 py-10 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-field text-gray-300">
        <Lock size={18} aria-hidden="true" />
      </span>
      <div>
        <p className="font-medium text-white">Locked</p>
        <p className="mt-1 text-sm text-gray-400">{hint || 'Enter the code from the creator to view this.'}</p>
      </div>

      <div className="flex w-full max-w-xs gap-2">
        <label htmlFor={`unlock-${block.id}`} className="sr-only">
          Unlock code
        </label>
        <input
          id={`unlock-${block.id}`}
          type="text"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          maxLength={64}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Code"
          disabled={checking}
          className="ui-field"
        />
        <button type="submit" disabled={checking || code.trim().length === 0} className="ui-btn-primary shrink-0">
          {checking ? 'Checking…' : 'Unlock'}
        </button>
      </div>

      <p role="status" className="min-h-[1.25rem] text-sm text-red-400">
        {message}
      </p>
    </form>
  )
}
