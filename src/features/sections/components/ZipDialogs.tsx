'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Download } from 'lucide-react'
import TurnstileWidget, { TURNSTILE_ENABLED } from '@/shared/components/TurnstileWidget'
import { extractImages, inspectZip, makeZip, type ZipPlan } from '@/shared/lib/zip-images'
import { getSectionImages } from '@/shared/lib/block-media'

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`

async function passBotCheck(token: string) {
  if (!TURNSTILE_ENABLED) return
  const res = await fetch('/api/bot-check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || 'Verification failed. Close this and try again.')
  }
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">
      <div role="dialog" aria-modal="true" className="w-full max-w-sm space-y-3 rounded-lg border border-gray-800 bg-black p-5 text-sm text-gray-300">
        <div className="flex justify-between gap-3">
          <h3 className="font-medium text-white">{title}</h3>
          <button type="button" onClick={onClose} className="text-gray-500 hover:text-white">Close</button>
        </div>
        {children}
      </div>
    </div>
  )
}

const primary = 'rounded bg-white px-4 py-2 text-black disabled:opacity-40'

export function ZipUploadDialog({
  file,
  onClose,
  onConfirm,
}: {
  file: File
  onClose: () => void
  onConfirm: (images: File[]) => void
}) {
  const [plan, setPlan] = useState<ZipPlan | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [token, setToken] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const closed = useRef(false)

  useEffect(() => {
    closed.current = false
    inspectZip(file).then(setPlan, (e) => setError(e.message))
    fetch('/api/storage/quota')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setRemaining(d.quota.remaining))
      .catch(() => {})
    return () => {
      closed.current = true
    }
  }, [file])

  const confirm = async () => {
    if (!plan) return
    setBusy(true)
    setError('')
    try {
      await passBotCheck(token)
      const { files, bad } = await extractImages(plan)
      if (closed.current) return
      if (!files.length) throw new Error('No readable images in this zip.')
      if (bad.length && !window.confirm(`${bad.length} file(s) are damaged or not really images. Upload the other ${files.length}?`)) {
        onClose()
        return
      }
      onConfirm(files)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read the zip.')
      setBusy(false)
    }
  }

  return (
    <Modal title={file.name} onClose={onClose}>
      {!plan && !error && <p>Reading file list…</p>}
      {plan && (
        <>
          <p>{plan.names.length} images found, {plan.skipped} skipped ({mb(plan.bytes)} before compression).</p>
          {remaining !== null && plan.bytes > remaining && (
            <p className="text-yellow-400">You have {mb(remaining)} of storage left. Some images may not fit.</p>
          )}
          {plan.hasFolders && <p>Folders will be merged into this one gallery, in folder order.</p>}
          <p className="text-gray-500">This page’s 18+ setting and this block’s lock apply to every image. If the page reloads, reopen this section to resume.</p>
          <TurnstileWidget onVerify={setToken} />
          <button type="button" className={primary} onClick={confirm} disabled={busy || !plan.names.length || (TURNSTILE_ENABLED && !token)}>
            {busy ? 'Unpacking…' : `Upload ${plan.names.length} images`}
          </button>
        </>
      )}
      {error && <p className="text-red-400">{error}</p>}
    </Modal>
  )
}

export function SectionDownloadButton({ title, blocks }: { title: string; blocks: unknown }) {
  const [open, setOpen] = useState(false)
  const [token, setToken] = useState('')
  const [done, setDone] = useState(0)
  const [failed, setFailed] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const got = useRef(new Map<string, Uint8Array>()) // kept so a retry only fetches what failed
  const verified = useRef(false)
  const cancelled = useRef(false)
  const urls = getSectionImages(blocks)

  const save = () => {
    const images = urls.flatMap((u) => (got.current.has(u) ? [{ bytes: got.current.get(u)! }] : []))
    const href = URL.createObjectURL(makeZip(images))
    const a = document.createElement('a')
    a.href = href
    a.download = `${title.replace(/[\\/:*?"<>|]+/g, '-').trim() || 'section'}.zip`
    a.click()
    setTimeout(() => URL.revokeObjectURL(href), 10000)
  }

  const run = async () => {
    setBusy(true)
    setError('')
    setFailed(0)
    try {
      if (!verified.current) {
        await passBotCheck(token)
        verified.current = true
      }
      const todo = urls.filter((u) => !got.current.has(u))
      let misses = 0
      const worker = async () => {
        for (let url = todo.shift(); url && !cancelled.current; url = todo.shift()) {
          try {
            const res = await fetch(url, { cache: 'reload' })
            if (!res.ok) throw new Error()
            got.current.set(url, new Uint8Array(await res.arrayBuffer()))
          } catch {
            misses++
          }
          setDone(got.current.size)
        }
      }
      await Promise.all([worker(), worker(), worker(), worker()])
      if (cancelled.current) return
      setFailed(misses)
      if (!misses) save()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Download failed.')
    } finally {
      setBusy(false)
    }
  }

  const close = () => {
    cancelled.current = true
    got.current.clear()
    verified.current = false
    setOpen(false)
    setToken('')
    setDone(0)
    setFailed(0)
    setError('')
  }

  if (!urls.length) return null

  return (
    <>
      <button type="button" onClick={() => { cancelled.current = false; setOpen(true) }} title="Download images as zip" className="shrink-0 p-1.5 text-gray-500 hover:text-white">
        <Download size={15} />
      </button>
      {open && (
        <Modal title="Download section images" onClose={close}>
          <p>{urls.length} images, numbered in page order. Text and audio are not included.</p>
          <TurnstileWidget onVerify={setToken} />
          {(busy || done > 0) && <p>{done} of {urls.length} fetched</p>}
          {failed > 0 && <p className="text-yellow-400">{failed} failed.</p>}
          {error && <p className="text-red-400">{error}</p>}
          <button type="button" className={primary} onClick={run} disabled={busy || (TURNSTILE_ENABLED && !token && !verified.current)}>
            {busy ? 'Downloading…' : failed ? 'Retry failed' : 'Download zip'}
          </button>
          {failed > 0 && done > 0 && (
            <button type="button" onClick={save} className="ml-3 underline">Save the {done} that worked</button>
          )}
        </Modal>
      )}
    </>
  )
}
