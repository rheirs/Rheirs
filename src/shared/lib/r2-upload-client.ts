/**
 * Client-side R2 Upload Helpers
 *
 * Browser-safe utilities for uploading files directly to R2 using presigned URLs.
 * This bypasses the API server for large files (avoiding Vercel's 4.5MB limit).
 *
 * Flow:
 * 1. Request presigned URL from /api/upload/presigned
 * 2. Upload file directly to R2 using presigned URL
 * 3. Confirm upload with /api/upload/confirm
 */

import { uploadFetch } from './upload-fetch'

export interface UploadProgress {
  loaded: number
  total: number
  percentage: number
}

export interface UploadOptions {
  folder?: string
  onProgress?: (percentage: number) => void
}

export class UploadError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly statusCode?: number
  ) {
    super(message)
    this.name = 'UploadError'
  }
}

export async function uploadImageToR2(
  file: File,
  userId: string,
  onProgress?: (percentage: number) => void,
  folder: string = 'gallery'
): Promise<string> {
  return uploadToR2(file, userId, { folder, onProgress })
}

export async function uploadAudioToR2(
  file: File,
  userId: string,
  onProgress?: (percentage: number) => void
): Promise<string> {
  return uploadToR2(file, userId, { folder: 'gallery', onProgress })
}

async function uploadToR2(
  file: File,
  userId: string,
  options: UploadOptions = {}
): Promise<string> {
  const { folder = 'gallery', onProgress } = options

  onProgress?.(0)
  
  let presignedData: {
    uploadUrl: string
    key: string
    publicUrl: string
  }

  try {
    const presignedResponse = await uploadFetch('/api/upload/presigned', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fileName: file.name,
        contentType: file.type,
        size: file.size,
        folder,
      }),
    })

    if (!presignedResponse.ok) {
      const errorData = await presignedResponse.json().catch(() => ({}))
      throw new UploadError(
        errorData.error || 'Failed to get upload URL',
        'PRESIGNED_REQUEST_FAILED',
        presignedResponse.status
      )
    }

    presignedData = await presignedResponse.json()
  } catch (error) {
    if (error instanceof UploadError) throw error
    throw new UploadError(
      'Network error while requesting upload URL',
      'NETWORK_ERROR'
    )
  }

  onProgress?.(10)

  try {
    const uploadResponse = await fetch(presignedData.uploadUrl, {
      method: 'PUT',
      body: file,
      headers: {
        'Content-Type': file.type,
      },
    })

    if (!uploadResponse.ok) {
      throw new UploadError(
        `Upload failed: ${uploadResponse.statusText}`,
        'R2_UPLOAD_FAILED',
        uploadResponse.status
      )
    }

    onProgress?.(90)
  } catch (error) {
    if (error instanceof UploadError) throw error
    throw new UploadError(
      'Network error during upload to storage',
      'UPLOAD_NETWORK_ERROR'
    )
  }

  try {
    const confirmResponse = await fetch('/api/upload/confirm', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        key: presignedData.key,
        size: file.size,
      }),
    })

    if (!confirmResponse.ok) {
      const errorData = await confirmResponse.json().catch(() => ({}))
      throw new UploadError(
        errorData.error || 'Failed to confirm upload',
        'CONFIRM_FAILED',
        confirmResponse.status
      )
    }

    onProgress?.(100)
    return presignedData.publicUrl
  } catch (error) {
    if (error instanceof UploadError) throw error
    throw new UploadError(
      'Network error while confirming upload',
      'CONFIRM_NETWORK_ERROR'
    )
  }
}

export async function uploadMultipleToR2(
  files: File[],
  userId: string,
  options: UploadOptions & {
    onTotalProgress?: (percentage: number) => void
  } = {}
): Promise<string[]> {
  const { onTotalProgress, ...uploadOptions } = options

  if (files.length === 0) {
    return []
  }

  const progressMap = new Map<number, number>()
  
  const updateTotalProgress = () => {
    if (!onTotalProgress) return
    const total = Array.from(progressMap.values()).reduce((sum, p) => sum + p, 0)
    const average = total / files.length
    onTotalProgress(Math.round(average))
  }

  const uploadPromises = files.map((file, index) =>
    uploadToR2(file, userId, {
      ...uploadOptions,
      onProgress: (percentage) => {
        progressMap.set(index, percentage)
        updateTotalProgress()
        options.onProgress?.(percentage)
      },
    })
  )

  return Promise.all(uploadPromises)
}

export function validateFile(
  file: File,
  maxSizeMB: number = 10
): { valid: boolean; error?: string } {
  const maxSizeBytes = maxSizeMB * 1024 * 1024

  if (file.size > maxSizeBytes) {
    return {
      valid: false,
      error: `File is too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum: ${maxSizeMB}MB`,
    }
  }

  const allowedImageTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
  ]

  const allowedAudioTypes = [
    'audio/mpeg',
    'audio/wav',
    'audio/ogg',
    'audio/webm',
    'audio/mp4',
  ]

  const isAllowedType = [...allowedImageTypes, ...allowedAudioTypes].includes(file.type)

  if (!isAllowedType) {
    return {
      valid: false,
      error: `File type not supported (${file.type}). Allowed: images and audio files.`,
    }
  }

  return { valid: true }
}
