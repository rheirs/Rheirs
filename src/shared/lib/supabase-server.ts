/**
 * Server-side Supabase clients for Server Components, Route Handlers and
 * Server Actions. Session state lives in cookies.
 *
 * Cookie handlers use the get/set/remove contract of the pinned @supabase/ssr
 * 0.1.0; the getAll/setAll contract only exists in later releases.
 */

import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function getSupabaseServerClient() {
  const cookieStore = cookies()

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'Missing Supabase environment variables. ' +
      'Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY'
    )
  }

  return createServerClient<any>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value
      },
      set(name: string, value: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value, ...options })
        } catch {
          // Server Components cannot write cookies; middleware refreshes the session instead.
        }
      },
      remove(name: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value: '', ...options })
        } catch {
        }
      },
    },
  })
}

/**
 * Service-role client that bypasses Row Level Security. Use only after the
 * caller has verified ownership of the resource, and never with untrusted input.
 * Returns null when the service key is not configured.
 */
export function getSupabaseAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    console.warn('[supabase-server] Service role key not configured')
    return null
  }

  return createServerClient<any>(supabaseUrl, serviceRoleKey, {
    cookies: {
      get() {
        return undefined
      },
      set() {},
      remove() {},
    },
  })
}

export type SupabaseServerClient = Awaited<ReturnType<typeof getSupabaseServerClient>>
