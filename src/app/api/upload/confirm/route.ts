/**
 * POST /api/upload/confirm
 *
 * Confirms a successful upload and increments user storage quota.
 * Called by client after presigned upload completes.
 *
 * Flow:
 * 1. Client uploads to R2 using presigned URL
 * 2. Client calls this endpoint with key and size
 * 3. Server increments user storage usage
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseServerClient } from '@/shared/lib/supabase-server'
import { checkStorageQuota, incrementStorageUsage } from '@/shared/lib/storage-quota'
import {
  ALLOWED_AUDIO_TYPES,
  ALLOWED_IMAGE_TYPES,
  MAX_AUDIO_SIZE,
  MAX_IMAGE_SIZE,
  deleteFromR2,
  getR2ObjectInfo,
} from '@/shared/lib/r2-storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface ConfirmRequest {
  key: string
  size: number
}

export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: ConfirmRequest
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400 }
    )
  }

  const { key, size } = body

  if (!key || typeof size !== 'number' || size <= 0) {
    return NextResponse.json(
      { error: 'Missing required fields: key, size' },
      { status: 400 }
    )
  }

  if (!key.startsWith(`rheirs/${user.id}/`)) {
    return NextResponse.json(
      { error: 'Invalid key - does not belong to user' },
      { status: 403 }
    )
  }

  // Never trust the client-reported size: read what R2 actually stored.
  const info = await getR2ObjectInfo(key)
  if (!info || info.size <= 0) {
    return NextResponse.json(
      { error: 'Uploaded file was not found. Please try the upload again.' },
      { status: 404 }
    )
  }

  const contentType = info.contentType.split(';')[0].trim().toLowerCase()
  const isImage = ALLOWED_IMAGE_TYPES.has(contentType)
  const isAudio = ALLOWED_AUDIO_TYPES.has(contentType)
  const maxSize = isAudio ? MAX_AUDIO_SIZE : MAX_IMAGE_SIZE

  if ((!isImage && !isAudio) || info.size > maxSize) {
    await deleteFromR2(key)
    return NextResponse.json(
      { error: 'File type or size is not allowed.' },
      { status: 400 }
    )
  }

  const quotaCheck = await checkStorageQuota(user.id, info.size)
  if (!quotaCheck.allowed) {
    await deleteFromR2(key)
    return NextResponse.json(
      { error: quotaCheck.error || 'Storage quota exceeded' },
      { status: 413 }
    )
  }

  try {
    await incrementStorageUsage(user.id, info.size)

    return NextResponse.json({
      success: true,
      message: 'Upload confirmed',
    })
  } catch (error) {
    console.error('[confirm/route] Failed to increment storage:', error)
    return NextResponse.json(
      { error: 'Failed to update storage quota' },
      { status: 500 }
    )
  }
}
