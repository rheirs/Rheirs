import { getSupabaseClient } from '@/shared/lib/supabase'

/** Fired when the number of updated bookmarks may have changed (the navbar listens). */
export const BOOKMARKS_CHANGED = 'bookmarks-changed'

/** True when items were added after the follower last looked. Muted and private pages never count. */
export function hasNewItems(
  bookmark: { last_seen_at?: string | null; muted?: boolean | null },
  section: { items_added_at?: string | null; visible?: boolean | null } | null | undefined
): boolean {
  if (bookmark.muted || !section?.items_added_at || !bookmark.last_seen_at) return false
  if (section.visible === false) return false
  return Date.parse(section.items_added_at) > Date.parse(bookmark.last_seen_at)
}

export async function countUpdatedBookmarks(): Promise<number> {
  // Errors (for example migration 059 not applied yet) just mean no badge
  const { data, error } = await (getSupabaseClient() as any).rpc('count_updated_bookmarks')
  return !error && typeof data === 'number' ? data : 0
}
