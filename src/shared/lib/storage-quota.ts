/**
 * Storage Quota Management
 * 
 * Tracks and enforces per-user storage limits to prevent abuse.
 * Free tier: 500MB total across all sections.
 * 
 * Future: Premium tier with higher limits (2GB, 10GB, etc.)
 */

import { getSupabaseServerClient, getSupabaseAdminClient } from './supabase-server'

export const STORAGE_LIMITS = {
  FREE_TIER: 500 * 1024 * 1024,      // 500 MB (524,288,000 bytes)
  PREMIUM_TIER: 10 * 1024 * 1024 * 1024, // 10 GB (10,737,418,240 bytes)
} as const

export interface StorageQuota {
  used: number          // Bytes used
  limit: number         // Bytes allowed
  remaining: number     // Bytes remaining
  percentage: number    // Usage percentage (0-100)
  isOverLimit: boolean  // Whether user exceeded quota
}

export interface StorageQuotaCheck {
  allowed: boolean      // Whether upload is allowed
  quota: StorageQuota   // Current quota status
  requiredSpace: number // Bytes needed for upload
  error?: string        // Error message if not allowed
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`
}

export async function getUserStorageQuota(userId: string): Promise<StorageQuota> {
  const supabase = await getSupabaseServerClient()
  
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('storage_used_bytes, is_premium')
    .eq('user_id', userId)
    .single()
  
  if (error || !profile) {
    console.error('[storage-quota] Failed to get user quota:', error)
    return {
      used: 0,
      limit: STORAGE_LIMITS.FREE_TIER,
      remaining: STORAGE_LIMITS.FREE_TIER,
      percentage: 0,
      isOverLimit: false,
    }
  }
  
  const used = profile.storage_used_bytes || 0
  const limit = profile.is_premium ? STORAGE_LIMITS.PREMIUM_TIER : STORAGE_LIMITS.FREE_TIER
  const remaining = Math.max(0, limit - used)
  const percentage = Math.min(100, (used / limit) * 100)
  const isOverLimit = used >= limit
  
  return {
    used,
    limit,
    remaining,
    percentage,
    isOverLimit,
  }
}

/**
 * Checks if a user can upload a file of given size
 */
export async function checkStorageQuota(
  userId: string,
  fileSize: number
): Promise<StorageQuotaCheck> {
  const quota = await getUserStorageQuota(userId)
  
  // Check if upload would exceed quota
  const wouldExceed = (quota.used + fileSize) > quota.limit
  
  if (wouldExceed) {
    return {
      allowed: false,
      quota,
      requiredSpace: fileSize,
      error: `Upload would exceed storage quota. You have ${formatBytes(quota.remaining)} remaining, but need ${formatBytes(fileSize)}.`,
    }
  }
  
  return {
    allowed: true,
    quota,
    requiredSpace: fileSize,
  }
}

/** Atomic, and service-role only: users cannot write these columns themselves. */
async function adjustStorageUsage(userId: string, delta: number): Promise<void> {
  const admin = getSupabaseAdminClient()
  const { error } = admin
    ? await admin.rpc('adjust_storage_usage', { p_user: userId, p_delta: delta })
    : { error: new Error('SUPABASE_SERVICE_ROLE_KEY is not set') }
  // Don't throw - this shouldn't fail an upload or delete that already happened
  if (error) console.error('[storage-quota] Failed to adjust storage:', error.message)
}

export const incrementStorageUsage = (userId: string, bytes: number) => adjustStorageUsage(userId, bytes)
export const decrementStorageUsage = (userId: string, bytes: number) => adjustStorageUsage(userId, -bytes)

/** Counts one stored object, once. Returns false if it doesn't fit in the quota. */
export async function recordUpload(userId: string, key: string, bytes: number): Promise<boolean> {
  const admin = getSupabaseAdminClient()
  if (!admin) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set')
  const { limit } = await getUserStorageQuota(userId)
  const { data, error } = await admin.rpc('record_upload', { p_user: userId, p_key: key, p_bytes: bytes, p_limit: limit })
  if (error) throw new Error(error.message)
  return data === true
}

/**
 * Recalculates storage usage from scratch by scanning all user content
 * Use this to fix discrepancies or backfill data
 */
export async function recalculateUserStorage(userId: string): Promise<number> {
  const supabase = await getSupabaseServerClient()
  
  // TODO: Implement actual calculation by scanning user's uploaded files
  // For now, just return current value
  const { data: profile } = await supabase
    .from('profiles')
    .select('storage_used_bytes')
    .eq('user_id', userId)
    .single()
  
  return profile?.storage_used_bytes || 0
}

/**
 * Gets storage usage statistics for all users (admin only)
 */
export async function getAllUsersStorageStats() {
  const supabase = await getSupabaseServerClient()
  
  const { data, error } = await supabase
    .from('profiles')
    .select('user_id, username, storage_used_bytes')
    .order('storage_used_bytes', { ascending: false })
    .limit(100)
  
  if (error) {
    console.error('[storage-quota] Failed to get storage stats:', error)
    return []
  }
  
  return data.map(profile => ({
    userId: profile.user_id,
    username: profile.username,
    used: profile.storage_used_bytes || 0,
    usedFormatted: formatBytes(profile.storage_used_bytes || 0),
    percentage: ((profile.storage_used_bytes || 0) / STORAGE_LIMITS.FREE_TIER) * 100,
  }))
}
