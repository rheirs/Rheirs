/**
 * Server-side gate for every route that accepts a file: a signed "passed the
 * bot check" cookie plus a per-user rate limit held in the database.
 */
import { createHmac, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { getSupabaseAdminClient } from './supabase-server'

const COOKIE = 'upload_pass'
const PASS_SECONDS = 60 * 60
const UPLOADS_PER_MINUTE = 90

const enabled = () => !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
const sign = (value: string) =>
  createHmac('sha256', process.env.TURNSTILE_SECRET_KEY!).update(`upload-pass:${value}`).digest('hex')

export function grantUploadPass(userId: string) {
  const value = `${userId}.${Math.floor(Date.now() / 1000) + PASS_SECONDS}`
  cookies().set(COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api',
    maxAge: PASS_SECONDS,
  })
}

function hasPass(userId: string): boolean {
  const [id, expires, signature] = (cookies().get(COOKIE)?.value ?? '').split('.')
  if (id !== userId || !signature || Number(expires) * 1000 < Date.now()) return false
  const expected = Buffer.from(sign(`${id}.${expires}`))
  const given = Buffer.from(signature)
  return given.length === expected.length && timingSafeEqual(given, expected)
}

/** Returns a response to send back when the upload must not proceed. */
export async function guardUpload(userId: string): Promise<NextResponse | null> {
  if (enabled()) {
    if (!process.env.TURNSTILE_SECRET_KEY) {
      return NextResponse.json({ error: 'Bot check is not configured.' }, { status: 503 })
    }
    if (!hasPass(userId)) {
      return NextResponse.json({ error: 'Verification required.', code: 'VERIFY_REQUIRED' }, { status: 403 })
    }
  }

  const admin = getSupabaseAdminClient()
  const { data, error } = admin
    ? await admin.rpc('take_upload_slot', { p_user: userId, p_max: UPLOADS_PER_MINUTE, p_seconds: 60 })
    : { data: null, error: new Error('no service role key') }
  if (error) {
    console.error('[upload-guard] rate limit unavailable:', error.message)
    return NextResponse.json({ error: 'Uploads are temporarily unavailable.' }, { status: 503 })
  }
  if (!data) {
    return NextResponse.json({ error: 'Rate limit exceeded. Please wait a minute.' }, { status: 429 })
  }
  return null
}
