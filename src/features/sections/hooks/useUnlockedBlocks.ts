'use client'

import { useCallback, useMemo, useState } from 'react'
import { Block } from '@/shared/lib/types'

type Released = Pick<Block, 'id' | 'type' | 'content'>

/**
 * Locked blocks (migration 057) arrive from the server as empty placeholders. This keeps the
 * content released by /api/blocks/unlock for the current visit and swaps it in, so every page
 * that shows blocks can reveal them the same way. Nothing here is persisted; the visitor's
 * saved codes live in unlock-codes.ts.
 */
export function useUnlockedBlocks(sectionId: string, blocks: Block[]) {
  const [released, setReleased] = useState<Record<string, Released>>({})
  const [sharedCode, setSharedCode] = useState<string | null>(null)

  const visibleBlocks = useMemo(
    () =>
      blocks.map((block) => {
        const real = block.locked ? released[`${sectionId}:${block.id}`] : undefined
        return real ? { ...block, type: real.type, content: real.content, locked: false } : block
      }),
    [blocks, sectionId, released]
  )

  const handleUnlocked = useCallback(
    (real: Released, code: string) => {
      setReleased((current) => ({ ...current, [`${sectionId}:${real.id}`]: real }))
      setSharedCode(code)
    },
    [sectionId]
  )

  return { blocks: visibleBlocks, sharedCode, handleUnlocked }
}
