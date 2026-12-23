/** Keeps unfinished gallery uploads in IndexedDB, so a reload doesn't lose them. */
import { useUploadQueue, type UploadTask } from '@/shared/stores/uploadQueueStore'

const STORE = 'tasks'
const MAX_AGE = 7 * 24 * 60 * 60 * 1000

function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return new Promise((resolve) => {
    // Storage can be unavailable (private windows, full disk). Uploading still works without it.
    try {
      const open = indexedDB.open('rheirs-uploads', 1)
      open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: 'id' })
      open.onerror = () => resolve(undefined)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction(STORE, mode)
        const request = work(tx.objectStore(STORE))
        tx.oncomplete = () => { db.close(); resolve(request.result) }
        tx.onabort = () => { db.close(); resolve(undefined) }
      }
    } catch {
      resolve(undefined)
    }
  })
}

const all = async () => ((await run('readonly', (s) => s.getAll())) ?? []) as UploadTask[]

if (typeof window !== 'undefined') {
  useUploadQueue.subscribe((state, prev) => {
    const before = new Map(prev.queue.map((t) => [t.id, t]))
    for (const task of state.queue) {
      const old = before.get(task.id)
      before.delete(task.id)
      // Write when added and when the upload gets its URL, not on every progress tick
      if (!old || old.url !== task.url) void run('readwrite', (s) => s.put(task))
    }
    for (const id of Array.from(before.keys())) void run('readwrite', (s) => s.delete(id))
  })
}

/** Call after a section saves: those uploads are safe now. */
export async function forgetSavedUploads(urls: string[]) {
  const saved = new Set(urls)
  for (const task of await all()) {
    if (task.url && saved.has(task.url)) await run('readwrite', (s) => s.delete(task.id))
  }
}

/** Puts one block's leftover uploads back in the queue. */
export async function restoreUploads(sectionId: string, blockId: string, existing: string[]) {
  const tasks = (await all())
    .filter((t) => t.sectionId === sectionId && t.blockId === blockId)
    .sort((a, b) => a.queuedAt - b.queuedAt || a.queueIndex - b.queueIndex)
  for (const task of tasks) {
    const queued = useUploadQueue.getState().queue.some((t) => t.id === task.id)
    if (queued) continue
    if (Date.now() - task.queuedAt > MAX_AGE || (task.url && existing.includes(task.url))) {
      await run('readwrite', (s) => s.delete(task.id))
      continue
    }
    useUploadQueue.getState().restoreTask(
      task.url
        ? { ...task, status: 'success', progress: 100 }
        : { ...task, status: 'queued', progress: 0, retryCount: 0, error: undefined }
    )
  }
}
