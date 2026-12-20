'use client'

import Image from 'next/image'
import { useState } from 'react'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'

interface GalleryImage {
  url: string
  caption?: string
  alt?: string
}

interface GalleryBlockProps {
  content: {
    images?: GalleryImage[]
  }
}

export default function GalleryBlock({ content }: GalleryBlockProps) {
  const { images = [] } = content
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  if (!images || images.length === 0) {
    return null
  }

  const openLightbox = (index: number) => {
    setLightboxIndex(index)
    document.body.style.overflow = 'hidden'
  }

  const closeLightbox = () => {
    setLightboxIndex(null)
    document.body.style.overflow = ''
  }

  const goToPrevious = () => {
    if (lightboxIndex !== null && lightboxIndex > 0) {
      setLightboxIndex(lightboxIndex - 1)
    }
  }

  const goToNext = () => {
    if (lightboxIndex !== null && lightboxIndex < images.length - 1) {
      setLightboxIndex(lightboxIndex + 1)
    }
  }

  return (
    <>
      <div className="gallery-block grid grid-cols-2 md:grid-cols-3 gap-4">
        {images.map((image, index) => (
          <button
            key={index}
            onClick={() => openLightbox(index)}
            className="relative aspect-square overflow-hidden rounded-lg bg-gray-100 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Image
              src={image.url}
              alt={image.alt || image.caption || `Gallery image ${index + 1}`}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 50vw, 33vw"
            />
          </button>
        ))}
      </div>

      {lightboxIndex !== null && (
        <div className="fixed inset-0 bg-black bg-opacity-95 z-50 flex items-center justify-center">
          <button
            onClick={closeLightbox}
            className="absolute top-4 right-4 text-white hover:text-gray-300 z-10"
          >
            <X size={32} />
          </button>

          {lightboxIndex > 0 && (
            <button
              onClick={goToPrevious}
              className="absolute left-4 text-white hover:text-gray-300 z-10"
            >
              <ChevronLeft size={48} />
            </button>
          )}

          {lightboxIndex < images.length - 1 && (
            <button
              onClick={goToNext}
              className="absolute right-4 text-white hover:text-gray-300 z-10"
            >
              <ChevronRight size={48} />
            </button>
          )}

          <div className="max-w-6xl max-h-screen p-8">
            <Image
              src={images[lightboxIndex].url}
              alt={images[lightboxIndex].alt || images[lightboxIndex].caption || ''}
              width={1920}
              height={1080}
              className="max-w-full max-h-full object-contain"
            />
            {images[lightboxIndex].caption && (
              <p className="text-white text-center mt-4">
                {images[lightboxIndex].caption}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  )
}
