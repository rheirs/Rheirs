/**
 * Client-side image compression utility
 * Converts images to WebP and compresses them before upload
 * Note: GIFs are not compressed to preserve animation
 */

export interface CompressOptions {
  maxWidth?: number
  maxHeight?: number
  quality?: number
  format?: 'webp' | 'jpeg' | 'png'
}

const DEFAULT_OPTIONS: Required<CompressOptions> = {
  maxWidth: 2500,
  maxHeight: 2500,
  quality: 0.87,
  format: 'webp',
}

export async function compressImage(
  file: File,
  options: CompressOptions = {}
): Promise<File> {
  if (file.type === 'image/gif') {
    return file
  }

  const opts = { ...DEFAULT_OPTIONS, ...options }

  // Resize-first strategy (Instagram's trick):
  // 1. Downscale resolution to max display size (throws away invisible pixels)
  // 2. Then apply lossy encoding (WebP/JPEG)
  // This gets 80% size reduction essentially "for free" perceptually
  
  const SKIP_THRESHOLD = 800 * 1024
  if (file.size < SKIP_THRESHOLD && file.type === `image/${opts.format}`) {
    return file
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      const img = new Image()

      img.onload = () => {
        try {
          let { width, height } = img
          
          if (width > opts.maxWidth) {
            height = (height * opts.maxWidth) / width
            width = opts.maxWidth
          }
          
          if (height > opts.maxHeight) {
            width = (width * opts.maxHeight) / height
            height = opts.maxHeight
          }

          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height

          const ctx = canvas.getContext('2d')
          if (!ctx) {
            reject(new Error('Failed to get canvas context'))
            return
          }

          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(img, 0, 0, width, height)

          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Failed to create blob'))
                return
              }

              const newFileName = file.name.replace(/\.[^/.]+$/, `.${opts.format}`)
              const newFile = new File([blob], newFileName, {
                type: `image/${opts.format}`,
                lastModified: Date.now(),
              })

              if (newFile.size < file.size) {
                resolve(newFile)
              } else {
                resolve(file)
              }
            },
            `image/${opts.format}`,
            opts.quality
          )
        } catch (error) {
          reject(error)
        }
      }

      img.onerror = () => {
        reject(new Error('Failed to load image'))
      }

      img.src = e.target?.result as string
    }

    reader.onerror = () => {
      reject(new Error('Failed to read file'))
    }

    reader.readAsDataURL(file)
  })
}

/**
 * Preset compression options for different use cases
 *
 * Rheirs-specific presets optimized for art/gallery platform:
 * - Higher quality than Instagram (quality 0.87-0.90 vs their ~0.75)
 * - Larger max dimensions for detail preservation (2500-3000px vs 1080px)
 * - WebP format for ~30% better compression than JPEG at same quality
 */
export const COMPRESSION_PRESETS = {
  avatar: {
    maxWidth: 400,
    maxHeight: 400,
    quality: 0.90,
    format: 'webp' as const,
  },
  banner: {
    maxWidth: 2000,
    maxHeight: 800,
    quality: 0.87,
    format: 'webp' as const,
  },
  gallery: {
    maxWidth: 2500,
    maxHeight: 2500,
    quality: 0.87,
    format: 'webp' as const,
  },
  galleryHighQuality: {
    maxWidth: 3000,
    maxHeight: 3000,
    quality: 0.90,
    format: 'webp' as const,
  },
  thumbnail: {
    maxWidth: 600,
    maxHeight: 600,
    quality: 0.82,
    format: 'webp' as const,
  },
  ogThumbnail: {
    maxWidth: 1200,
    maxHeight: 630,
    quality: 0.85,
    format: 'jpeg' as const,
  },
}

/**
 * Maximum file size constant (20MB)
 * Increased from 10MB to accommodate higher quality art/photography
 * Most files will be well under this after client-side compression
 */
export const MAX_FILE_SIZE = 20 * 1024 * 1024

export const MAX_COMPRESSED_FILE_SIZE = 15 * 1024 * 1024

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!file.type.startsWith('image/')) {
    return { valid: false, error: 'File must be an image' }
  }

  if (file.size > MAX_FILE_SIZE) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1)
    return { 
      valid: false, 
      error: `File is too large (${sizeMB}MB). Maximum file size is 20MB.` 
    }
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { valid: false, error: 'Unsupported image format. Use JPG, PNG, WebP, or GIF' }
  }

  return { valid: true }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}
