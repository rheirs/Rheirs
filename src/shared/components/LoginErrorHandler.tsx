'use client'

import { AlertCircle } from 'lucide-react'

interface LoginErrorHandlerProps {
  error: string | null
  className?: string
}

export function LoginErrorHandler({ error, className = '' }: LoginErrorHandlerProps) {
  if (!error) {
    return null
  }

  return (
    <div
      role="alert"
      className={`bg-red-950 border border-red-800 rounded-lg px-4 py-3 flex gap-3 items-start ${className}`}
    >
      <AlertCircle className="text-red-400 flex-shrink-0 mt-0.5" size={18} />
      <p className="text-sm text-red-200">{error}</p>
    </div>
  )
}
