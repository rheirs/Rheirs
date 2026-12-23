/**
 * Unlock codes a visitor has entered, remembered in this browser so a locked block
 * opens again on the next visit. Keyed by page and block. If the creator changes the
 * code, the saved one stops working and is removed on the next attempt.
 * Storage can be blocked or full, so every access is wrapped.
 */

const STORAGE_KEY = 'rheirs_block_codes'

type CodeMap = Record<string, string>

function read(): CodeMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? (parsed as CodeMap) : {}
  } catch {
    return {}
  }
}

function write(map: CodeMap) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    // Not remembered, still unlocked for this visit
  }
}

const keyFor = (sectionId: string, blockId: string) => `${sectionId}:${blockId}`

export function getSavedCode(sectionId: string, blockId: string): string | null {
  return read()[keyFor(sectionId, blockId)] ?? null
}

export function saveCode(sectionId: string, blockId: string, code: string) {
  const map = read()
  map[keyFor(sectionId, blockId)] = code
  write(map)
}

export function forgetCode(sectionId: string, blockId: string) {
  const map = read()
  delete map[keyFor(sectionId, blockId)]
  write(map)
}
