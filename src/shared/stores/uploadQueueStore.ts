import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type UploadStatus = 
  | 'queued'
  | 'validating'
  | 'compressing'
  | 'uploading'
  | 'success'
  | 'error'

export interface UploadTask {
  id: string
  file: File
  fileName: string
  fileSize: number
  sectionId: string
  blockId: string
  batchId: string
  status: UploadStatus
  progress: number
  error?: string
  url?: string
  retryCount: number
  queuedAt: number
  queueIndex: number
  startedAt?: number
  completedAt?: number
}

export const UPLOADS_PER_MINUTE = 60

interface UploadQueueState {
  queue: UploadTask[]
  uploadsThisMinute: number[]   // Array of timestamps for rate limiting
  isMinimized: boolean
  
  addToQueue: (task: Omit<UploadTask, 'id' | 'status' | 'progress' | 'retryCount' | 'queuedAt' | 'queueIndex'>) => string
  updateTask: (id: string, updates: Partial<UploadTask>) => void
  restoreTask: (task: UploadTask) => void
  removeTask: (id: string) => void
  clearCompleted: () => void
  clearAll: () => void
  retryFailed: () => void
  recordUpload: () => void
  canUpload: () => boolean
  getUploadableCount: () => number
  toggleMinimize: () => void
  
  getPendingCount: () => number
  getActiveCount: () => number
  getCompletedCount: () => number
  getFailedCount: () => number
  getTotalProgress: () => number
}

export const useUploadQueue = create<UploadQueueState>()(
  persist(
    (set, get) => ({
      queue: [],
      uploadsThisMinute: [],
      isMinimized: false,

      addToQueue: (task) => {
        const state = get()
        const id = `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        
        const now = Date.now()
        
        const currentBatchTasks = state.queue.filter(t => t.batchId === task.batchId)
        const queueIndex = currentBatchTasks.length
        
        const newTask: UploadTask = {
          ...task,
          id,
          status: 'queued',
          progress: 0,
          retryCount: 0,
          queuedAt: now,
          queueIndex,
        }
        
        set((state) => ({
          queue: [...state.queue, newTask],
        }))
        
        return id
      },

      restoreTask: (task) => {
        set((state) => ({ queue: [...state.queue, task] }))
      },

      updateTask: (id, updates) => {
        set((state) => ({
          queue: state.queue.map((task) =>
            task.id === id ? { ...task, ...updates } : task
          ),
        }))
      },

      removeTask: (id) => {
        set((state) => ({
          queue: state.queue.filter((task) => task.id !== id),
        }))
      },

      clearCompleted: () => {
        set((state) => ({
          queue: state.queue.filter((task) => task.status !== 'success'),
        }))
      },

      clearAll: () => {
        set({ queue: [] })
      },

      retryFailed: () => {
        set((state) => ({
          queue: state.queue.map((task) =>
            task.status === 'error'
              ? { ...task, status: 'queued', progress: 0, error: undefined, retryCount: task.retryCount + 1 }
              : task
          ),
        }))
      },

      // Record an upload completion for rate limiting
      recordUpload: () => {
        const now = Date.now()
        set((state) => ({
          uploadsThisMinute: [...state.uploadsThisMinute, now],
        }))
      },

      canUpload: () => {
        const { uploadsThisMinute } = get()
        const oneMinuteAgo = Date.now() - 60000
        
        const recentUploads = uploadsThisMinute.filter((t) => t > oneMinuteAgo)
        
        if (recentUploads.length !== uploadsThisMinute.length) {
          set({ uploadsThisMinute: recentUploads })
        }
        
        return recentUploads.length < UPLOADS_PER_MINUTE
      },

      getUploadableCount: () => {
        const { uploadsThisMinute } = get()
        const oneMinuteAgo = Date.now() - 60000
        const recentUploads = uploadsThisMinute.filter((t) => t > oneMinuteAgo)
        return Math.max(0, UPLOADS_PER_MINUTE - recentUploads.length)
      },

      toggleMinimize: () => {
        set((state) => ({ isMinimized: !state.isMinimized }))
      },

      getPendingCount: () => {
        return get().queue.filter((t) => t.status === 'queued').length
      },

      getActiveCount: () => {
        return get().queue.filter((t) => 
          t.status === 'validating' || 
          t.status === 'compressing' || 
          t.status === 'uploading'
        ).length
      },

      getCompletedCount: () => {
        return get().queue.filter((t) => t.status === 'success').length
      },

      getFailedCount: () => {
        return get().queue.filter((t) => t.status === 'error').length
      },

      getTotalProgress: () => {
        const { queue } = get()
        if (queue.length === 0) return 0
        
        const totalProgress = queue.reduce((sum, task) => sum + task.progress, 0)
        return Math.round(totalProgress / queue.length)
      },
    }),
    {
      name: 'rheirs-upload-queue',
      partialize: (state) => ({
        isMinimized: state.isMinimized,
      }),
    }
  )
)
