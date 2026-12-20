'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastMessage {
  id: string
  type: ToastType
  message: string
  duration?: number
}

interface ToastContextType {
  /** Accepts (type, message) or (message, type) so both call styles work. */
  addToast: ToastAdder
}

type ToastAdder = {
  (type: ToastType, message: string, duration?: number): void
  (message: string, type?: ToastType, duration?: number): void
}

const TOAST_TYPES: readonly string[] = ['success', 'error', 'info', 'warning']

const ToastContext = createContext<ToastContextType | undefined>(undefined)

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return context
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const addToast: ToastAdder = (a: string, b?: string | number, c?: number) => {
    // (type, message, duration?) when the first argument is a toast type, otherwise (message, type?, duration?)
    const typeFirst = TOAST_TYPES.includes(a) && typeof b === 'string'
    const type = (typeFirst ? a : typeof b === 'string' && TOAST_TYPES.includes(b) ? b : 'info') as ToastType
    const message = typeFirst ? (b as string) : a
    const duration = typeFirst ? c : typeof b === 'number' ? b : c
    const id = Math.random().toString(36).substring(2, 9)
    const defaultDurations = {
      success: 5000,
      error: 7000,
      info: 5000,
      warning: 6000,
    }
    const finalDuration = duration ?? defaultDurations[type]

    setToasts((prev) => [...prev, { id, type, message, duration: finalDuration }])

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, finalDuration)
  }

  const dismiss = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-md">
          {toasts.map((toast) => (
            <ToastItem key={toast.id} {...toast} onDismiss={dismiss} />
          ))}
        </div>
      )}
    </ToastContext.Provider>
  )
}

function ToastItem({ 
  id, 
  type, 
  message, 
  onDismiss 
}: ToastMessage & { onDismiss: (id: string) => void }) {
  const bgColors = {
    success: 'bg-green-600',
    error: 'bg-red-600',
    info: 'bg-blue-600',
    warning: 'bg-yellow-600',
  }

  return (
    <div
      className={`${bgColors[type]} text-white px-4 py-3 rounded-lg shadow-lg flex items-center justify-between gap-3 animate-slide-in`}
      role="alert"
    >
      <p className="text-sm">{message}</p>
      <button
        onClick={() => onDismiss(id)}
        className="text-white hover:text-gray-200 font-bold text-xl leading-none"
        aria-label="Close"
      >
        ×
      </button>
    </div>
  )
}
