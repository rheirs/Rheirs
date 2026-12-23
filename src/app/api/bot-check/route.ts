import { grantUploadPass } from '@/shared/lib/upload-guard'
import { NextResponse } from 'next/server'
import { getSupabaseServerClient } from '@/shared/lib/supabase-server'
import { checkRateLimit, getClientIP, RateLimits } from '@/shared/lib/rate-limit'

/** Verifies a Cloudflare Turnstile token before a zip upload or section download. */
export async function POST(request: Request) {
  const ip = getClientIP(request)
  const limit = checkRateLimit(`bot-check:${ip}`, RateLimits.NORMAL)
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute.' }, { status: 429, headers: limit.headers })
  }

  const supabase = await getSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) {
    return NextResponse.json({ error: 'Bot check is not configured.' }, { status: 503 })
  }

  const body = await request.json().catch(() => null)
  const token = typeof body?.token === 'string' ? body.token.slice(0, 2048) : ''
  if (!token) return NextResponse.json({ error: 'Missing verification.' }, { status: 400 })

  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
  })
  const result = await res.json().catch(() => null)
  if (!result?.success) {
    return NextResponse.json({ error: 'Verification failed. Close this and try again.' }, { status: 403 })
  }
  grantUploadPass(user.id)
  return NextResponse.json({ ok: true })
}
