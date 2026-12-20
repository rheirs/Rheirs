'use client'

import { useState, useRef } from 'react'
import { X, Upload } from 'lucide-react'
import { useToast } from './Toast'

interface AvatarUploadDialogProps {
  isOpen: boolean
  onClose: () => void
  onUpload: (file: File) => Promise<void>
  onSkip?: () => void
}

export default function AvatarUploadDialog({
  isOpen,
  onClose,
  onUpload,
  onSkip,
}: AvatarUploadDialogProps) {
  const [preview, setPreview] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { addToast } = useToast()

  if (!isOpen) return null

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    
    if (!selectedFile) return

    if (!selectedFile.type.startsWith('image/')) {
      addToast('error', 'Please select an image file')
      return
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      addToast('error', 'Image must be smaller than 5MB')
      return
    }

    setFile(selectedFile)

    const reader = new FileReader()
    reader.onloadend = () => {
      setPreview(reader.result as string)
    }
    reader.readAsDataURL(selectedFile)
  }

  const handleUpload = async () => {
    if (!file) return

    setUploading(true)

    try {
      await onUpload(file)
      addToast('success', 'Avatar uploaded successfully')
      handleClose()
    } catch (error) {
      console.error('Upload failed:', error)
      addToast('error', 'Failed to upload avatar')
    } finally {
      setUploading(false)
    }
  }

  const handleClose = () => {
    setPreview(null)
    setFile(null)
    setUploading(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-ink-raised border border-ink-line text-white rounded-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold">Upload Avatar</h3>
          <button
            onClick={handleClose}
            className="text-gray-500 hover:text-gray-300"
            disabled={uploading}
          >
            <X size={24} />
          </button>
        </div>

        <div className="space-y-4">
          {!preview ? (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-ink-line-strong rounded-lg p-8 hover:border-blue-500 transition-colors flex flex-col items-center gap-3"
            >
              <Upload size={48} className="text-gray-400" />
              <div className="text-center">
                <p className="text-gray-300 font-medium">Choose an image</p>
                <p className="text-sm text-gray-500">PNG, JPG, GIF up to 5MB</p>
              </div>
            </button>
          ) : (
            <div className="space-y-4">
              <div className="relative w-48 h-48 mx-auto">
                <img
                  src={preview}
                  alt="Avatar preview"
                  className="w-full h-full object-cover rounded-full border-4 border-ink-line"
                />
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full px-4 py-2 border border-ink-line-strong rounded-lg hover:bg-gray-800 transition-colors"
                disabled={uploading}
              >
                Choose Different Image
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {onSkip && !preview && (
            <button
              onClick={onSkip}
              className="w-full px-4 py-2 text-gray-400 hover:text-gray-200 transition-colors"
            >
              Skip for now
            </button>
          )}

          {preview && (
            <div className="flex gap-3 pt-4">
              <button
                onClick={handleClose}
                className="flex-1 px-4 py-2 border border-ink-line-strong rounded-lg hover:bg-gray-800 transition-colors"
                disabled={uploading}
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={uploading}
              >
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
