'use client'

import { useState, useCallback } from 'react'
import { X, Upload, FileImage, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { SUPABASE_FUNCTIONS, SUPABASE_HEADERS } from '@/lib/supabase'
import type { UploadResult } from '@/types'

interface UploadModalProps {
  isOpen: boolean
  onClose: () => void
  onUploadComplete: (images: UploadResult[], albumId: string, sessionId: string) => void
}

export default function UploadModal({ isOpen, onClose, onUploadComplete }: UploadModalProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<{
    stage: string
    current: number
    total: number
  } | null>(null)

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragging(true)
    } else if (e.type === 'dragleave') {
      setIsDragging(false)
    }
  }, [])

  const validateFiles = (fileList: FileList): File[] => {
    const validFiles: File[] = []
    const maxSize = 10 * 1024 * 1024 // 10MB
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i]
      if (!validTypes.includes(file.type)) {
        setError(`${file.name}: Unsupported format. Please use JPG, PNG, or WebP.`)
        continue
      }
      if (file.size > maxSize) {
        setError(`${file.name}: File too large. Maximum size is 10MB.`)
        continue
      }
      validFiles.push(file)
    }

    return validFiles
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    setError(null)

    const droppedFiles = validateFiles(e.dataTransfer.files)
    setFiles((prev) => [...prev, ...droppedFiles])
  }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    if (e.target.files) {
      const selectedFiles = validateFiles(e.target.files)
      setFiles((prev) => [...prev, ...selectedFiles])
    }
  }

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  const handleUpload = async () => {
    if (files.length < 10) {
      setError('Please upload at least 10 images to create your memory book.')
      return
    }

    setUploading(true)
    setError(null)
    setUploadProgress({ stage: 'Initializing...', current: 0, total: files.length })

    try {
      // Check if Supabase functions are available (not in demo mode)
      if (!SUPABASE_FUNCTIONS.createAlbum || !SUPABASE_FUNCTIONS.uploadImages) {
        throw new Error('Upload functionality requires Supabase configuration. Please check your environment settings.')
      }

      const functionHeaders = {
        'Content-Type': 'application/json',
        ...(SUPABASE_HEADERS ?? {}),
      }

      // Step 1: Create album
      setUploadProgress({ stage: 'Creating album...', current: 0, total: files.length })
      
      const albumResponse = await fetch(SUPABASE_FUNCTIONS.createAlbum, {
        method: 'POST',
        headers: functionHeaders,
      })

      if (!albumResponse.ok) {
        const errorText = await albumResponse.text()
        console.error('Album creation failed:', errorText)
        throw new Error(`Failed to create album. Server responded with status ${albumResponse.status}. Please try again.`)
      }

      const albumData = await albumResponse.json()
      
      if (!albumData.data || !albumData.data.albumId || !albumData.data.sessionId) {
        throw new Error('Invalid response from server. Album creation may have failed.')
      }

      const { albumId, sessionId } = albumData.data

      // Step 2: Convert files to base64 with progress
      setUploadProgress({ stage: 'Processing images...', current: 0, total: files.length })
      
      const imagesData = await Promise.all(
        files.map(async (file, index) => {
          try {
            const base64Data = await convertToBase64(file)
            setUploadProgress({ 
              stage: 'Processing images...', 
              current: index + 1, 
              total: files.length 
            })
            return {
              base64Data,
              filename: file.name,
            }
          } catch (err) {
            console.error(`Failed to process ${file.name}:`, err)
            throw new Error(`Failed to process image: ${file.name}. Please try again.`)
          }
        })
      )

      // Step 3: Upload images
      setUploadProgress({ stage: 'Uploading to server...', current: 0, total: 1 })
      
      const uploadResponse = await fetch(SUPABASE_FUNCTIONS.uploadImages, {
        method: 'POST',
        headers: functionHeaders,
        body: JSON.stringify({
          images: imagesData,
          albumId,
          sessionId,
        }),
      })

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json().catch(() => ({}))
        const errorMessage = errorData.error?.message || `Upload failed with status ${uploadResponse.status}`
        console.error('Upload failed:', errorData)
        throw new Error(`Upload error: ${errorMessage}. Please check your connection and try again.`)
      }

      const uploadData = await uploadResponse.json()
      
      if (!uploadData.data || !uploadData.data.images) {
        throw new Error('Invalid response from server. Upload may have failed.')
      }

      setUploadProgress({ stage: 'Complete!', current: files.length, total: files.length })
      setSuccess(true)

      // Wait a moment to show success message
      setTimeout(() => {
        onUploadComplete(uploadData.data.images, albumId, sessionId)
        onClose()
        // Reset state
        setFiles([])
        setSuccess(false)
        setUploadProgress(null)
      }, 1500)
    } catch (err) {
      console.error('Upload error:', err)
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred during upload.'
      setError(errorMessage)
      setUploadProgress(null)
    } finally {
      setUploading(false)
    }
  }

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
    setError(null)
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={uploading ? undefined : onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
          >
            <div
              className="relative w-full rounded-3xl p-6 shadow-2xl md:p-8"
              style={{
                background: 'var(--bg-surface)',
                boxShadow: 'var(--shadow-xl)',
                maxWidth: '48rem', // 768px
                maxHeight: '90vh',
                overflowY: 'auto',
                width: '100%',
                minWidth: '320px',
              }}
            >
              {/* Header */}
              <div className="mb-4 flex items-center justify-between md:mb-6">
                <h2
                  className="text-2xl font-semibold md:text-3xl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Upload Your Photos
                </h2>
                <button
                  onClick={onClose}
                  disabled={uploading}
                  className="rounded-xl p-2 transition-colors hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-50"
                  aria-label="Close"
                >
                  <X size={24} style={{ color: 'var(--text-secondary)' }} />
                </button>
              </div>

              {/* Drop Zone */}
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`relative mb-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 transition-all md:mb-6 md:p-8 ${
                  isDragging
                    ? 'scale-[1.01] border-[var(--accent-warm)] bg-[var(--accent-warm-glow)]'
                    : 'border-[var(--text-tertiary)]'
                } ${uploading ? 'pointer-events-none opacity-50' : ''}`}
                style={{
                  backgroundColor: isDragging
                    ? 'var(--accent-warm-glow)'
                    : 'transparent',
                  minHeight: '250px',
                  width: '100%',
                }}
              >
                <Upload
                  size={40}
                  className="mb-3 md:mb-4"
                  style={{ color: 'var(--accent-warm)', width: '40px', height: '40px' }}
                />
                <p
                  className="mb-2 text-base font-medium md:text-lg"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Drag and drop your photos here
                </p>
                <p className="mb-3 text-xs md:mb-4 md:text-sm" style={{ color: 'var(--text-secondary)' }}>
                  or click the button below to browse
                </p>
                <label>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={handleFileSelect}
                    className="hidden"
                    disabled={uploading}
                  />
                  <span
                    className="inline-block cursor-pointer rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-105 md:px-6 md:py-3 md:text-base"
                    style={{
                      background: uploading ? 'var(--text-tertiary)' : 'var(--accent-warm-gradient)',
                      boxShadow: uploading ? 'none' : 'var(--shadow-warm-glow)',
                      pointerEvents: uploading ? 'none' : 'auto',
                    }}
                  >
                    Choose Photos
                  </span>
                </label>
                <p className="mt-3 text-xs md:mt-4" style={{ color: 'var(--text-tertiary)' }}>
                  Minimum 10 images • JPG, PNG, or WebP • Max 10MB per file
                </p>
              </div>

              {/* Upload Progress */}
              {uploadProgress && (
                <div className="mb-4 rounded-xl border border-[var(--accent-warm)] p-4 md:mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      {uploadProgress.stage}
                    </span>
                    <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {uploadProgress.current}/{uploadProgress.total}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: 'var(--accent-warm-gradient)' }}
                      initial={{ width: '0%' }}
                      animate={{ 
                        width: uploadProgress.total > 0 
                          ? `${(uploadProgress.current / uploadProgress.total) * 100}%` 
                          : '0%' 
                      }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>
              )}

              {/* File List */}
              {files.length > 0 && !uploading && (
                <div className="mb-4 max-h-36 overflow-y-auto rounded-xl border border-[var(--text-tertiary)] p-3 md:mb-6 md:max-h-48 md:p-4">
                  <div className="space-y-2">
                    {files.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between rounded-lg p-2 hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <FileImage size={20} style={{ color: 'var(--accent-warm)' }} className="flex-shrink-0" />
                          <span className="text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                            {file.name}
                          </span>
                          <span className="text-xs flex-shrink-0" style={{ color: 'var(--text-tertiary)' }}>
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </span>
                        </div>
                        <button
                          onClick={() => removeFile(index)}
                          className="rounded p-1 transition-colors hover:bg-red-100 dark:hover:bg-red-900/20 flex-shrink-0 ml-2"
                        >
                          <X size={16} style={{ color: 'var(--color-error)' }} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {files.length} image{files.length !== 1 ? 's' : ''} selected
                    {files.length < 10 && ` • ${10 - files.length} more needed`}
                  </p>
                </div>
              )}

              {/* Messages */}
              {error && (
                <div className="mb-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 dark:bg-red-900/20">
                  <AlertCircle size={20} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--color-error)' }} />
                  <p className="text-sm flex-1" style={{ color: 'var(--color-error)' }}>
                    {error}
                  </p>
                </div>
              )}

              {success && (
                <div className="mb-4 flex items-center gap-2 rounded-lg bg-green-50 p-3 dark:bg-green-900/20">
                  <CheckCircle size={20} style={{ color: 'var(--color-success)' }} />
                  <p className="text-sm" style={{ color: 'var(--color-success)' }}>
                    Upload successful! Creating your memory book...
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-3">
                <button
                  onClick={onClose}
                  disabled={uploading}
                  className="rounded-xl border-2 border-[var(--accent-warm)] px-6 py-3 font-semibold transition-colors hover:bg-[var(--accent-warm-glow)] disabled:opacity-50"
                  style={{ color: 'var(--accent-warm)' }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={uploading || files.length < 10}
                  className="rounded-xl px-6 py-3 font-semibold text-white transition-transform hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 flex items-center gap-2"
                  style={{
                    background: (uploading || files.length < 10) ? 'var(--text-tertiary)' : 'var(--accent-warm-gradient)',
                    boxShadow: (uploading || files.length < 10) ? 'none' : 'var(--shadow-warm-glow)',
                  }}
                >
                  {uploading ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    `Upload ${files.length} Image${files.length !== 1 ? 's' : ''}`
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
