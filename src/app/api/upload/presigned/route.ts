/**
 * POST /api/upload/presigned
 *
 * Generates a presigned URL for direct browser-to-R2 upload.
 * This avoids proxying files through the API server and bypasses Vercel's 4.5MB limit.
 *
 * Flow:
 * 1. Client requests presigned URL with file metadata
 * 2. Server generates presigned URL and returns it
 * 3. Client uploads directly to R2 using presigned URL
 * 4. Client calls /api/upload/confirm to register the upload
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseServerClient } from '@/shared/lib/supabase-server'
import { checkStorageQuota } from '@/shared/lib/storage-quota'
import { checkRateLimit, getClientIP, RateLimits } from '@/shared/lib/rate-limit'
import {
  generatePresignedUploadUrl,
  ALLOWED_IMAGE_TYPES,
  ALLOWED_AUDIO_TYPES,
  MAX_IMAGE_SIZE,
  MAX_AUDIO_SIZE,
} from '@/shared/lib/r2-storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface PresignedRequest {
  fileName: string
  contentType: string
  size: number
  folder?: string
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

  const limit = checkRateLimit(`presigned:${getClientIP(request)}`, RateLimits.GALLERY_UPLOAD)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please try again shortly.' },
      { status: 429, headers: limit.headers }
    )
  }

  let body: PresignedRequest
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400 }
    )
  }

  const { fileName, contentType, size, folder = 'gallery' } = body

  if (!fileName || !contentType || typeof size !== 'number' || size <= 0) {
    return NextResponse.json(
      { error: 'Missing required fields: fileName, contentType, size' },
      { status: 400 }
    )
  }

  if (!/^[a-z-]+$/.test(folder)) {
    return NextResponse.json({ error: 'Invalid folder' }, { status: 400 })
  }

  const normalizedType = contentType.split(';')[0].trim().toLowerCase()
  const isImage = ALLOWED_IMAGE_TYPES.has(normalizedType)
  const isAudio = ALLOWED_AUDIO_TYPES.has(normalizedType)

  if (!isImage && !isAudio) {
    return NextResponse.json(
      { error: 'File type not allowed. Allowed types: images (JPEG, PNG, GIF, WebP, SVG) and audio (MP3, WAV, OGG, WebM, M4A)' },
      { status: 400 }
    )
  }

  const maxSize = isAudio ? MAX_AUDIO_SIZE : MAX_IMAGE_SIZE
  if (size > maxSize) {
    const maxMB = maxSize / (1024 * 1024)
    return NextResponse.json(
      { error: `File too large. Maximum size: ${maxMB}MB` },
      { status: 400 }
    )
  }

  const quotaCheck = await checkStorageQuota(user.id, size)
  if (!quotaCheck.allowed) {
    return NextResponse.json(
      { error: quotaCheck.error || 'Storage quota exceeded' },
      { status: 413 }
    )
  }

  try {
    const result = await generatePresignedUploadUrl(
      {
        folder: `users/${user.id}/${folder}`,
        fileName,
        contentType: normalizedType,
      },
      3600
    )

    return NextResponse.json({
      uploadUrl: result.uploadUrl,
      key: result.key,
      publicUrl: result.publicUrl,
    })
  } catch (error) {
    console.error('[presigned/route] Failed to generate presigned URL:', error)
    return NextResponse.json(
      { error: 'Failed to generate upload URL' },
      { status: 500 }
    )
  }
}
