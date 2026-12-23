import { guardUpload } from '@/shared/lib/upload-guard'
import { getSupabaseServerClient } from '@/shared/lib/supabase-server'
import { NextResponse } from 'next/server'
import {
  uploadFile,
  STORAGE_CONFIGURED,
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE,
} from '@/shared/lib/storage'
import { checkRateLimit, getClientIP, RateLimits } from '@/shared/lib/rate-limit'

export async function POST(request: Request) {
  // Rate limiting — cheapest check first
  const ip = getClientIP(request)
  const rateLimitResult = checkRateLimit(ip, RateLimits.PROFILE_UPLOAD)

  if (!rateLimitResult.allowed) {
    return NextResponse.json(
      { error: 'Too many upload requests. Please try again later.' },
      {
        status: 429,
        headers: rateLimitResult.headers,
      }
    )
  }

  if (!STORAGE_CONFIGURED) {
    return NextResponse.json(
      { error: 'Image upload is not configured. Contact support.' },
      { status: 503 }
    )
  }

  // Auth — second cheapest check
  const supabase = await getSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const blocked = await guardUpload(user.id)
  if (blocked) return blocked

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 })
  }

  const file = formData.get('file') as File | null
  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }

  // Validate before uploading
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: 'Invalid file type. Allowed: JPEG, PNG, GIF, WebP, SVG.' },
      { status: 400 }
    )
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return NextResponse.json(
      { error: 'File too large. Maximum size is 10 MB.' },
      { status: 400 }
    )
  }

  try {
    const uploadResult = await uploadFile(file.stream(), {
      folder: `users/${user.id}/banners`,
      fileName: file.name,
      contentType: file.type,
    })

    return NextResponse.json(
      {
        url: uploadResult.url,
        publicId: uploadResult.key, // R2 key
        provider: uploadResult.provider,
      },
      { headers: rateLimitResult.headers }
    )
  } catch (err) {
    console.error('[banner/route] Upload failed:', err)
    console.error('[banner/route] Error details:', {
      message: err instanceof Error ? err.message : 'unknown',
      stack: err instanceof Error ? err.stack : undefined,
      type: err instanceof Error ? err.constructor.name : typeof err,
    })
    
    // Return more helpful error message
    const errorMessage = err instanceof Error ? err.message : 'Banner upload failed. Please try again.'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}