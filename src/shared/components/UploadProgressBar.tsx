'use client'

import { useUploadQueue } from '@/shared/stores/uploadQueueStore'
import { Loader2, X, CheckCircle } from 'lucide-react'

export default function UploadProgressBar() {
  const {
    queue,
    getPendingCount,
    getActiveCount,
    getCompletedCount,
    getTotalProgress,
    isMinimized,
    toggleMinimize,
    clearCompleted,
  } = useUploadQueue()

  const pendingCount = getPendingCount()
  const activeCount = getActiveCount()
  const completedCount = getCompletedCount()
  const totalProgress = getTotalProgress()

  if (queue.length === 0) {
    return null
  }

  if (isMinimized && completedCount === queue.length) {
    return null
  }

  return (
    <div className="fixed bottom-4 right-4 bg-white rounded-lg shadow-lg border border-gray-200 max-w-sm w-full z-50">
      <div className="p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            {activeCount > 0 && (
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            )}
            <h3 className="font-semibold text-gray-900">
              {activeCount > 0 ? 'Uploading...' : 'Uploads Complete'}
            </h3>
          </div>
          <button
            onClick={toggleMinimize}
            className="text-gray-500 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>

        {activeCount > 0 && (
          <>
            <div className="mb-2">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${totalProgress}%` }}
                />
              </div>
            </div>
            <p className="text-sm text-gray-600">
              {activeCount} uploading, {pendingCount} waiting
            </p>
          </>
        )}

        {activeCount === 0 && completedCount > 0 && (
          <div className="flex items-center gap-2">
            <CheckCircle size={20} className="text-green-600" />
            <p className="text-sm text-gray-600">
              {completedCount} {completedCount === 1 ? 'file' : 'files'} uploaded
            </p>
            <button
              onClick={clearCompleted}
              className="ml-auto text-sm text-blue-600 hover:text-blue-700"
            >
              Clear
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
