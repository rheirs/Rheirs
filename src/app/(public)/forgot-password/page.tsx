'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle, CheckCircle } from 'lucide-react'
import { getSupabaseBrowserClient } from '@/shared/lib/supabase-browser'
import TurnstileWidget, { TURNSTILE_ENABLED } from '@/shared/components/TurnstileWidget'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaReset, setCaptchaReset] = useState(0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const trimmed = email.trim()
    if (!trimmed) {
      setError('Enter the email address for your account')
      return
    }

    setLoading(true)
    const supabase = getSupabaseBrowserClient()
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmed, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      captchaToken: captchaToken ?? undefined,
    })
    setLoading(false)

    // Only surface problems that are not about whether the account exists, so this form
    // can't be used to find out which emails are registered.
    if (resetError && (resetError.status === 429 || /captcha/i.test(resetError.message))) {
      setError(
        resetError.status === 429
          ? 'Too many requests. Please wait a few minutes and try again.'
          : 'Bot check failed. Please try again.'
      )
      setCaptchaToken(null)
      setCaptchaReset((n) => n + 1)
      return
    }

    setSent(true)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black p-4">
      <div className="ui-card max-w-md w-full p-8 sm:p-10">
        <h1 className="text-4xl font-serif text-center mb-2">Reset password</h1>
        <p className="text-gray-400 text-center mb-8 text-sm">
          Enter your email and we will send you a link to choose a new password.
        </p>

        {sent ? (
          <div className="bg-green-950 border border-green-800 rounded-lg px-4 py-3 flex gap-3 items-start">
            <CheckCircle className="text-green-400 flex-shrink-0 mt-0.5" size={18} />
            <p className="text-sm text-green-200">
              If an account exists for that email, a reset link is on its way. Open it in the same
              browser you used here. The link expires after a while, so use it soon.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="ui-label">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="ui-field py-2.5"
                placeholder="you@example.com"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
              />
            </div>

            <TurnstileWidget onVerify={setCaptchaToken} />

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
              disabled={loading || !email.trim() || (TURNSTILE_ENABLED && !captchaToken)}
              className="ui-btn-primary w-full py-3 mt-2"
            >
              {loading ? 'Sending...' : 'Send reset link'}
            </button>
          </form>
        )}

        <div className="mt-8 pt-6 border-t border-ink-line">
          <p className="text-center text-gray-500 text-sm">
            <Link href="/login" className="text-white hover:text-gray-200 font-medium transition">
              Back to log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
