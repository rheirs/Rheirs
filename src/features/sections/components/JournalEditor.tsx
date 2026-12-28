'use client'

import { useRef, useState } from 'react'
import { ImagePlus, Pencil, Trash2, X } from 'lucide-react'
import { Block } from '@/shared/lib/types'
import { sanitizeUrl } from '@/shared/lib/sanitize'
import { MAX_ENTRY_IMAGES } from '@/shared/lib/journal'

const MAX_LENGTH = 4000
const MAX_THOUGHTS = 200

export default function JournalEditor({
  block,
  onUpdate,
  upload,
}: {
  block: Block
  onUpdate: (updates: Partial<Block>) => void
  upload: (file: File) => Promise<string | null>
}) {
  const thoughts = block.content.entries || []
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [images, setImages] = useState<Array<{ url: string }>>([])
  const [uploading, setUploading] = useState(false)
  const picker = useRef<HTMLInputElement>(null)

  const addImages = async (files: FileList | null) => {
    const picked = Array.from(files || []).slice(0, MAX_ENTRY_IMAGES - images.length)
    if (picker.current) picker.current.value = ''
    setUploading(true)
    for (const file of picked) {
      const url = await upload(file)
      if (url) setImages((prev) => [...prev, { url }])
    }
    setUploading(false)
  }

  const save = (next: typeof thoughts) => onUpdate({ content: { ...block.content, entries: next } })

  const reset = () => {
    setDraft('')
    setImages([])
    setEditing(null)
  }

  const submit = () => {
    const text = draft.trim()
    if ((!text && images.length === 0) || uploading) return
    const now = new Date().toISOString()
    save(
      editing
        ? thoughts.map((t) => (t.id === editing ? { ...t, text, images, editedAt: now } : t))
        : [{ id: `t_${Date.now()}`, text, images, createdAt: now }, ...thoughts]
    )
    reset()
  }

  return (
    <div className="space-y-2">
      <textarea
        value={draft}
        maxLength={MAX_LENGTH}
        rows={4}
        onChange={(e) => setDraft(e.target.value)}
        className="ui-field w-full"
        placeholder="What are you thinking?"
        aria-label="Write a thought"
      />
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((image, i) => (
            <div key={image.url} className="relative">
              <img src={sanitizeUrl(image.url)} alt="" className="h-20 w-20 rounded-lg object-cover" />
              <button type="button" aria-label={`Remove picture ${i + 1}`} onClick={() => setImages(images.filter((x) => x.url !== image.url))} className="absolute -right-1.5 -top-1.5 rounded-full bg-black p-1 text-white">
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3">
        <input ref={picker} type="file" accept="image/*" multiple hidden onChange={(e) => addImages(e.target.files)} />
        <button type="button" onClick={() => picker.current?.click()} disabled={uploading || images.length >= MAX_ENTRY_IMAGES} className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white disabled:opacity-40">
          <ImagePlus size={16} />
          {uploading ? 'Uploading…' : `${images.length}/${MAX_ENTRY_IMAGES}`}
        </button>
        <button type="button" onClick={submit} disabled={uploading || (!draft.trim() && images.length === 0) || (!editing && thoughts.length >= MAX_THOUGHTS)} className="ui-btn-primary ui-btn-sm disabled:opacity-40">
          {editing ? 'Save edit' : 'Post'}
        </button>
        {editing && (
          <button type="button" onClick={reset} className="text-xs text-gray-400 hover:text-white">Cancel</button>
        )}
        {thoughts.length >= MAX_THOUGHTS && (
          <span className="text-xs text-gray-500">This block is full. Add another Journal block.</span>
        )}
      </div>

      <ul className="max-h-72 divide-y divide-ink-line overflow-y-auto">
        {thoughts.map((t) => (
          <li key={t.id} className="flex items-start gap-2 py-2">
            <div className="min-w-0 flex-1">
              <div className="text-xs text-gray-500">{new Date(t.createdAt).toLocaleString()}</div>
              <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm text-gray-200">{t.text || `${t.images?.length || 0} picture(s)`}</p>
            </div>
            <button type="button" aria-label="Edit thought" onClick={() => { setEditing(t.id); setDraft(t.text); setImages(t.images || []) }} className="p-1 text-gray-500 hover:text-white">
              <Pencil size={14} />
            </button>
            <button
              type="button"
              aria-label="Delete thought"
              onClick={() => {
                save(thoughts.filter((x) => x.id !== t.id))
                if (editing === t.id) reset()
              }}
              className="p-1 text-gray-500 hover:text-red-400"
            >
              <Trash2 size={14} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
