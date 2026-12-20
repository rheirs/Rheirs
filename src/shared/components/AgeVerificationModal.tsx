'use client'

import { X } from 'lucide-react'

interface AgeVerificationModalProps {
  isOpen: boolean
  onConfirm: () => void
  onCancel?: () => void
}

export default function AgeVerificationModal({
  isOpen,
  onConfirm,
  onCancel,
}: AgeVerificationModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold">Age Verification Required</h3>
          {onCancel && (
            <button
              onClick={onCancel}
              className="text-gray-500 hover:text-gray-700"
            >
              <X size={24} />
            </button>
          )}
        </div>

        <div className="space-y-4">
          <p className="text-gray-600">
            This content is marked as NSFW (Not Safe For Work) and may contain
            adult or mature themes.
          </p>

          <p className="text-gray-600">
            By continuing, you confirm that you are at least 18 years old and
            agree to view this type of content.
          </p>

          <div className="flex gap-3 pt-4">
            {onCancel && (
              <button
                onClick={onCancel}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              onClick={onConfirm}
              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              I am 18+
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
