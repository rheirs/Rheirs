import { getSupabaseBrowserClient } from '@/shared/lib/supabase-browser'

export interface Thread {
  id: string
  owner_id: string
  sender_id: string
  last_author_id: string
  last_message_at: string
  owner_read_at: string | null
  sender_read_at: string | null
}

export const MAIL_EVENT = 'rheirs-mail'
export const db = () => getSupabaseBrowserClient() as any

export function isUnread(t: Thread, me: string) {
  const readAt = me === t.owner_id ? t.owner_read_at : t.sender_read_at
  return t.last_author_id !== me && (!readAt || new Date(readAt) < new Date(t.last_message_at))
}
