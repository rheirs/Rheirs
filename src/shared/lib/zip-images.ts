/** Browser-side zip reading and writing. Nothing here runs on the server. */
import { unzipSync, zipSync, type Zippable } from 'fflate'

export const ZIP_LIMITS = {
  archive: 200 * 1024 * 1024,
  unpacked: 300 * 1024 * 1024,
  entries: 1000,
  images: 200,
  image: 20 * 1024 * 1024,
}

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp',
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/** Folder by folder, so page2 comes before page10 and chapters stay together. */
function naturalPath(a: string, b: string): number {
  const x = a.split('/')
  const y = b.split('/')
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const order = collator.compare(x[i], y[i])
    if (order) return order
  }
  return x.length - y.length
}

/** The real type from the first bytes, whatever the file is called. */
function sniff(b: Uint8Array): string | null {
  const text = (from: number, to: number) => String.fromCharCode(...Array.from(b.subarray(from, to)))
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b[0] === 0x89 && text(1, 4) === 'PNG') return 'image/png'
  if (text(0, 4) === 'GIF8') return 'image/gif'
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return 'image/webp'
  return null
}

export interface ZipPlan {
  data: Uint8Array
  names: string[]
  bytes: number
  skipped: number
  hasFolders: boolean
}

/** Reads only the file list, and rejects oversized archives before unpacking anything. */
export async function inspectZip(file: File): Promise<ZipPlan> {
  if (file.size > ZIP_LIMITS.archive) throw new Error('Zip is larger than 200 MB.')
  const data = new Uint8Array(await file.arrayBuffer())

  const entries: { name: string; size: number }[] = []
  let total = 0
  try {
    unzipSync(data, {
      filter: (f) => {
        if (!f.name.endsWith('/')) {
          entries.push({ name: f.name, size: f.originalSize })
          total += f.originalSize
        }
        return false
      },
    })
  } catch {
    throw new Error('This file could not be read as a zip.')
  }
  if (entries.length > ZIP_LIMITS.entries) throw new Error(`Zip has more than ${ZIP_LIMITS.entries} files.`)
  if (total > ZIP_LIMITS.unpacked) throw new Error('Zip unpacks to more than 300 MB.')

  const seen = new Set<string>()
  const images = entries.filter(({ name, size }) => {
    const hidden = name.split('/').some((part) => part.startsWith('.') || part === '__MACOSX')
    const ext = name.split('.').pop()!.toLowerCase()
    if (hidden || !TYPES[ext] || size === 0 || size > ZIP_LIMITS.image || seen.has(name)) return false
    seen.add(name)
    return true
  })
  if (images.length > ZIP_LIMITS.images) throw new Error(`Zip has more than ${ZIP_LIMITS.images} images.`)

  return {
    data,
    names: images.map((e) => e.name).sort(naturalPath),
    bytes: images.reduce((sum, e) => sum + e.size, 0),
    skipped: entries.length - images.length,
    hasFolders: new Set(images.map((e) => e.name.split('/').slice(0, -1).join('/'))).size > 1,
  }
}

export async function extractImages(plan: ZipPlan): Promise<{ files: File[]; bad: string[] }> {
  const files: File[] = []
  const bad: string[] = []
  for (const name of plan.names) {
    try {
      const bytes = unzipSync(plan.data, { filter: (f) => f.name === name })[name]
      const type = sniff(bytes)
      if (!type) throw new Error('not an image')
      const base = name.split('/').pop()!
      files.push(new File([bytes], base, { type }))
    } catch {
      bad.push(name)
    }
    await new Promise((r) => setTimeout(r, 0)) // keep the page responsive
  }
  return { files, bad }
}

/** Flat zip, numbered in page order. Images are already compressed, so they are only stored. */
export function makeZip(images: { bytes: Uint8Array }[]): Blob {
  const out: Zippable = {}
  images.forEach(({ bytes }, i) => {
    const ext = sniff(bytes)?.split('/')[1].replace('jpeg', 'jpg') ?? 'img'
    out[`${String(i + 1).padStart(3, '0')}.${ext}`] = bytes
  })
  return new Blob([zipSync(out, { level: 0 })], { type: 'application/zip' })
}
