'use client'

import { useState } from 'react'
import { Flag, X } from 'lucide-react'
import { useToast } from '@/shared/components/Toast'

interface ReportButtonProps {
  sectionId: string
  sectionTitle: string
  className?: string
}

export default function ReportButton({ 
  sectionId, 
  sectionTitle, 
  className = '' 
}: ReportButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const { addToast } = useToast()

  const reasons = [
    'Spam or misleading',
    'Inappropriate content',
    'Harassment or hate speech',
    'Violence or harmful content',
    'Copyright violation',
    'Other',
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!reason) {
      addToast('error', 'Please select a reason')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/sections/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sectionId,
          reason,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to submit report')
      }

      addToast('success', 'Report submitted. Thank you for helping keep our community safe.')
      setIsOpen(false)
      setReason('')
    } catch (error) {
      console.error('Failed to submit report:', error)
      addToast('error', 'Failed to submit report. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className={`inline-flex items-center gap-2 text-gray-600 hover:text-red-600 transition-colors ${className}`}
        title="Report content"
      >
        <Flag size={18} />
        <span className="text-sm">Report</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold">Report Content</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>

            <p className="text-gray-600 text-sm mb-4">
              You are reporting: <strong>{sectionTitle}</strong>
            </p>

            <form onSubmit={handleSubmit}>
              <div className="space-y-2 mb-6">
                {reasons.map((r) => (
                  <label
                    key={r}
                    className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    <input
                      type="radio"
                      name="reason"
                      value={r}
                      checked={reason === r}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-4 h-4 text-red-600"
                    />
                    <span className="text-sm">{r}</span>
                  </label>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={loading || !reason}
                >
                  {loading ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
