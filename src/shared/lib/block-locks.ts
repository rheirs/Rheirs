import { Block, BlockLock, Section } from './types'

/**
 * Editor-side helpers for "Require a code" blocks (migration 057).
 *
 * In the editor a locked block holds its real content and a `lock` with the code the
 * owner is typing. The database trigger turns that into a hash plus a public
 * placeholder, so the plaintext code only travels in the save request.
 */

export const MIN_CODE_LENGTH = 4
export const MAX_CODE_LENGTH = 64

export function hasValidCode(lock: BlockLock | undefined): boolean {
  const code = lock?.code?.trim() ?? ''
  return code.length >= MIN_CODE_LENGTH && code.length <= MAX_CODE_LENGTH
}

/** A block set to "Require a code" that has no usable code yet. */
export function isLockPending(block: Block): boolean {
  return !!block.lock?.enabled && !block.lock.hasCode && !hasValidCode(block.lock)
}

export function hasPendingLock(blocks: Block[]): boolean {
  return blocks.some(isLockPending)
}

export function hasLockedBlocks(blocks: Block[]): boolean {
  return blocks.some((block) => !!block.lock?.enabled)
}

/** What goes to the database: only a valid code is sent, and editor-only fields are dropped. */
export function blocksForSave(blocks: Block[]): Block[] {
  return blocks.map((block) => {
    if (!block.lock?.enabled) {
      const { lock: _lock, ...rest } = block
      return rest
    }
    const lock: BlockLock = { enabled: true }
    if (block.lock.label?.trim()) lock.label = block.lock.label.trim()
    if (hasValidCode(block.lock)) lock.code = block.lock.code!.trim()
    return { ...block, lock }
  })
}

/** After a successful save, a block whose code went through now has a stored code. */
export function markLocksSaved(blocks: Block[]): Block[] {
  return blocks.map((block) =>
    block.lock?.enabled && hasValidCode(block.lock) ? { ...block, lock: { ...block.lock, hasCode: true } } : block
  )
}

export interface OwnerLockedRow {
  section_id: string
  block_id: string
  block_type: string
  content: Block['content']
  label: string | null
}

/** Put the owner's real locked content back over the placeholders the database returns. */
export function mergeOwnerLocked<T extends Pick<Section, 'id' | 'blocks'>>(sections: T[], rows: OwnerLockedRow[]): T[] {
  if (rows.length === 0) return sections
  const byKey = new Map(rows.map((row) => [`${row.section_id}:${row.block_id}`, row]))

  return sections.map((section) => ({
    ...section,
    blocks: (section.blocks || []).map((block) => {
      const row = block.locked ? byKey.get(`${section.id}:${block.id}`) : undefined
      if (!row) return block
      return {
        id: block.id,
        type: row.block_type as Block['type'],
        position: block.position,
        content: row.content,
        lock: { enabled: true, hasCode: true, label: row.label ?? block.lock?.label },
      }
    }),
  }))
}
