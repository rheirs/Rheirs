/**
 * Browser-side Supabase Client
 *
 * Creates a Supabase client for use in React components and client-side code.
 * Uses cookies for session management (SSR-compatible).
 */

import { createBrowserClient } from '@supabase/ssr'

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
    supabaseAnonKey
  )

  return browserClient
}

export type SupabaseClient = ReturnType<typeof getSupabaseClient>
