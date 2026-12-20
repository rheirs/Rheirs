'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { AlertCircle, Eye, EyeOff } from 'lucide-react'
import { getSupabaseBrowserClient } from '@/shared/lib/supabase-browser'
import { useToast } from '@/shared/components/Toast'
import {
  PASSWORD_MIN,
  getPasswordStrength,
  newPasswordSchema,
} from '@/shared/lib/validation/account-schemas'

type Status = 'checking' | 'ready' | 'invalid'

const STRENGTH_STYLE = {
  weak: { label: 'Weak', bar: 'w-1/3 bg-red-500' },
  fair: { label: 'Fair', bar: 'w-2/3 bg-amber-400' },
  strong: { label: 'Strong', bar: 'w-full bg-emerald-400' },
} as const

export default function ResetPasswordPage() {
  const [status, setStatus] = useState<Status>('checking')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const { addToast } = useToast()

  // The emailed link goes through /auth/callback, which exchanges the code for a session.
  // Arriving here without a session means the link was expired, already used, or opened
  // in a different browser from the one that requested it.
  useEffect(() => {
    const supabase = getSupabaseBrowserClient()
    supabase.auth.getSession().then(({ data }) => {
      setStatus(data.session ? 'ready' : 'invalid')
    })
  }, [])

  const strength = password ? STRENGTH_STYLE[getPasswordStrength(password)] : null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const check = newPasswordSchema.safeParse(password)
    if (!check.success) {
      setError(check.error.issues[0]?.message ?? 'Invalid password')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)
    const supabase = getSupabaseBrowserClient()
    const { error: updateError } = await supabase.auth.updateUser({ password })

    if (updateError) {
      setError(updateError.message)
      setLoading(false)
      return
    }

    await supabase.auth.signOut({ scope: 'others' }).catch(() => {})

    addToast('success', 'Password updated')
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black p-4">
      <div className="ui-card max-w-md w-full p-8 sm:p-10">
        <h1 className="text-4xl font-serif text-center mb-2">New password</h1>

        {status === 'checking' && (
          <p className="text-gray-400 text-center text-sm mt-6">Checking your link...</p>
        )}

        {status === 'invalid' && (
          <div className="mt-6 space-y-5">
            <div
              role="alert"
              className="bg-red-950 border border-red-800 rounded-lg px-4 py-3 flex gap-3 items-start"
            >
              <AlertCircle className="text-red-400 flex-shrink-0 mt-0.5" size={18} />
              <p className="text-sm text-red-200">
                This reset link is invalid or has expired. Request a new one and open it in the same
                browser.
              </p>
            </div>
            <Link href="/forgot-password" className="ui-btn-primary block w-full py-3 text-center">
              Request a new link
            </Link>
          </div>
        )}

        {status === 'ready' && (
          <>
            <p className="text-gray-400 text-center mb-8 text-sm">
              Choose a new password (at least {PASSWORD_MIN} characters).
            </p>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="password" className="ui-label">
                  New password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={show ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="ui-field py-2.5 pr-12"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition"
                    aria-label={show ? 'Hide password' : 'Show password'}
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {strength && (
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-1.5 flex-1 rounded-full bg-gray-800 overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${strength.bar}`} />
                    </div>
                    <span className="text-xs text-gray-500">{strength.label}</span>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="confirm" className="ui-label">
                  Confirm new password
                </label>
                <input
                  id="confirm"
                  type={show ? 'text' : 'password'}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="ui-field py-2.5"
                  autoComplete="new-password"
                  required
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="bg-red-950 border border-red-800 rounded-lg px-4 py-3 flex gap-3 items-start"
                >
                  <AlertCircle className="text-red-400 flex-shrink-0 mt-0.5" size={18} />
                  <p className="text-sm text-red-200">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !password || !confirm}
                className="ui-btn-primary w-full py-3 mt-2"
              >
                {loading ? 'Saving...' : 'Update password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
