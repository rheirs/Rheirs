'use client'

import { useCallback, useEffect, useState } from 'react'
import TurnstileWidget from '@/shared/components/TurnstileWidget'
import { onVerifyRequest } from '@/shared/lib/upload-fetch'

export default function UploadVerifyGate() {
  const [request, setRequest] = useState<{ done: (passed: boolean) => void } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    onVerifyRequest((done) => {
      setError('')
      setRequest({ done })
    })
    return () => onVerifyRequest(null)
  }, [])

  const finish = useCallback(
    (passed: boolean) => {
      request?.done(passed)
      setRequest(null)
    },
    [request]
  )

  const verified = useCallback(
    async (token: string) => {
      const res = await fetch('/api/bot-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      }).catch(() => null)
      if (res?.ok) finish(true)
      else setError('Verification failed. Cancel and try the upload again.')
    },
    [finish]
  )

  if (!request) return null

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4">
      <div role="dialog" aria-modal="true" className="space-y-3 rounded-lg border border-gray-800 bg-black p-5 text-sm text-gray-300">
        <p className="text-white">Quick check before uploading</p>
        <TurnstileWidget onVerify={verified} />
        {error && <p className="text-red-400">{error}</p>}
        <button type="button" onClick={() => finish(false)} className="underline">Cancel</button>
      </div>
    </div>
  )
}
