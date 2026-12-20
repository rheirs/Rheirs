'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/shared/lib/supabase'

interface AuthRedirectProps {
  redirectTo?: string
}

export default function AuthRedirect({ redirectTo = '/dashboard' }: AuthRedirectProps) {
  const router = useRouter()

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    const supabase = getSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (user) {
      router.push(redirectTo)
    }
  }

  return null
}
