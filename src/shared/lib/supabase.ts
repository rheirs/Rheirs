/**
 * Browser-side Supabase Client
 *
 * Creates a Supabase client for use in React components and client-side code.
 * Uses cookies for session management (SSR-compatible).
 */

import { createBrowserClient } from '@supabase/ssr'

/**
 * supabase-js waits forever for its cross-tab auth lock. On phones a suspended tab can keep
 * holding it, which leaves every session check (menu, settings, editor) loading for good.
 * After 5 seconds, carry on without the lock.
 */
async function boundedLock<R>(name: string, _timeout: number, fn: () => Promise<R>): Promise<R> {
  if (typeof navigator === 'undefined' || !navigator.locks) return fn()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  let started = false
  try {
    return (await navigator.locks.request(name, { signal: controller.signal }, () => {
      started = true
      clearTimeout(timer)
      return fn()
    })) as R
  } catch (error) {
    if (!started && controller.signal.aborted) return fn()
    throw error
  } finally {
    clearTimeout(timer)
  }
}

/** A stalled auth request must fail rather than hang. Uploads and saves are left alone. */
const fetchWithAuthTimeout: typeof fetch = (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (!url.includes('/auth/v1/') || init?.signal) return fetch(input, init)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  return fetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer))
}

let browserClient: ReturnType<typeof createBrowserClient<any>> | null = null

export function getSupabaseClient() {
  if (browserClient) {
    return browserClient
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'Missing Supabase environment variables. ' +
      'Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY'
    )
  }

  browserClient = createBrowserClient<any>(
    supabaseUrl,
    supabaseAnonKey,
    {
      // Must be present once options are passed; empty means use document.cookie
      cookies: {},
      global: { fetch: fetchWithAuthTimeout },
    } as any
  )

  // supabase-js 2.40 drops the `lock` option, so set it on the auth client and start
  // initialisation again, or it would still wait on the unbounded default.
  const auth = browserClient.auth as any
  auth.lock = boundedLock
  auth.initializePromise = null
  auth.initialize()

  return browserClient
}

export type SupabaseClient = ReturnType<typeof getSupabaseClient>
