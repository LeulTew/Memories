'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload as UploadIcon, Moon, Sun, BookOpen } from 'lucide-react'
import dynamic from 'next/dynamic'
import UploadModal from '@/components/UploadModal'
import type { UploadResult } from '@/types'

// Dynamically import components to avoid SSR issues
const Book3DView = dynamic(() => import('@/components/Book3DView'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="text-center">
        <div
          className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[var(--accent-warm)] border-t-transparent mx-auto"
        />
        <p style={{ color: 'var(--text-secondary)' }}>
          Loading 3D book...
        </p>
      </div>
    </div>
  ),
})

// Photo Book component - using react-pageflip with user's working example logic
const PhotoBook = dynamic(() => import('@/components/PhotoBook'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="text-center">
        <div
          className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[var(--accent-warm)] border-t-transparent mx-auto"
        />
        <p style={{ color: 'var(--text-secondary)' }}>
          Loading photo book...
        </p>
      </div>
    </div>
  ),
})

// Demo images for showcase - using available JPG files from /public/demo/
const DEMO_IMAGES: UploadResult[] = [
  { id: '1', url: '/demo/photo_01.jpg', storagePath: 'demo/photo_01.jpg', pageOrder: 0, filename: 'photo_01.jpg' },
  { id: '2', url: '/demo/photo_02.jpg', storagePath: 'demo/photo_02.jpg', pageOrder: 1, filename: 'photo_02.jpg' },
  { id: '3', url: '/demo/photo_03.jpg', storagePath: 'demo/photo_03.jpg', pageOrder: 2, filename: 'photo_03.jpg' },
  { id: '4', url: '/demo/photo_04.jpg', storagePath: 'demo/photo_04.jpg', pageOrder: 3, filename: 'photo_04.jpg' },
  { id: '5', url: '/demo/photo_05.jpg', storagePath: 'demo/photo_05.jpg', pageOrder: 4, filename: 'photo_05.jpg' },
  { id: '6', url: '/demo/photo_06.jpg', storagePath: 'demo/photo_06.jpg', pageOrder: 5, filename: 'photo_06.jpg' },
  { id: '7', url: '/demo/photo_07.jpg', storagePath: 'demo/photo_07.jpg', pageOrder: 6, filename: 'photo_07.jpg' },
  { id: '8', url: '/demo/photo_08.jpg', storagePath: 'demo/photo_08.jpg', pageOrder: 7, filename: 'photo_08.jpg' },
  { id: '9', url: '/demo/photo_09.jpg', storagePath: 'demo/photo_09.jpg', pageOrder: 8, filename: 'photo_09.jpg' },
  { id: '10', url: '/demo/photo_10.jpg', storagePath: 'demo/photo_10.jpg', pageOrder: 9, filename: 'photo_10.jpg' },
  { id: '11', url: '/demo/photo_11.jpg', storagePath: 'demo/photo_11.jpg', pageOrder: 10, filename: 'photo_11.jpg' },
  { id: '12', url: '/demo/photo_12.jpg', storagePath: 'demo/photo_12.jpg', pageOrder: 11, filename: 'photo_12.jpg' },
]

function PhotoBookApp() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [images, setImages] = useState<UploadResult[]>(DEMO_IMAGES) // Start with demo images
  const [albumId, setAlbumId] = useState<string | null>('demo-album')
  const [sessionId, setSessionId] = useState<string | null>('demo-session')
  const [currentPage, setCurrentPage] = useState(0)
  const [showDemoNotice, setShowDemoNotice] = useState(true)
  const [bookState, setBookState] = useState<'3d' | 'opened'>('3d') // Track book state

  // For react-pageflip: each page is individual, plus front/back covers
  const evenImageCount = images.length % 2 === 0 ? images.length : images.length + 1
  const totalPages = evenImageCount + 2 // ensure even spreads with covers

  useEffect(() => {
    // Check system preference
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const stored = localStorage.getItem('theme') as 'light' | 'dark' | null
    const initialTheme = stored || (prefersDark ? 'dark' : 'light')
    setTheme(initialTheme)
    
    // Apply theme class immediately
    if (initialTheme === 'dark') {
      document.documentElement.classList.add('dark')
      document.documentElement.classList.remove('light')
    } else {
      document.documentElement.classList.add('light')
      document.documentElement.classList.remove('dark')
    }
    
    // Hide demo notice after 5 seconds
    const timer = setTimeout(() => {
      setShowDemoNotice(false)
    }, 5000)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    // Update theme class when theme changes
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
      document.documentElement.classList.remove('light')
    } else {
      document.documentElement.classList.add('light')
      document.documentElement.classList.remove('dark')
    }
  }, [theme])

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
  }

  const handleBookOpen = () => {
    // Transition from 3D view to page flipping view
    setBookState('opened')
  }

  const handleCloseBook = () => {
    // Return to 3D view
    setBookState('3d')
    setCurrentPage(0)
  }

  const handleUploadComplete = (
    uploadedImages: UploadResult[],
    newAlbumId: string,
    newSessionId: string
  ) => {
    setImages(uploadedImages)
    setAlbumId(newAlbumId)
    setSessionId(newSessionId)
    setCurrentPage(0)
    setShowDemoNotice(false)
    setBookState('3d') // Reset to 3D view with new images
  }

  const handlePageChange = (pageNumber: number) => {
    console.log('Page changed to:', pageNumber, 'Total pages:', totalPages)
    setCurrentPage(pageNumber)
  }

  return (
    <main
      className="relative h-screen w-full overflow-hidden"
      style={{ background: 'var(--bg-gradient-depth)' }}
    >
      {/* Demo Notice */}
      {showDemoNotice && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed left-1/2 top-6 z-20 -translate-x-1/2"
        >
          <div
            className="rounded-2xl px-6 py-3 shadow-lg backdrop-blur-sm"
            style={{
              background: 'rgba(255, 107, 74, 0.95)',
              color: '#FFFFFF',
            }}
          >
            <p className="text-sm font-medium">
              Demo Mode: Viewing sample album. Upload your own photos to create your memory book!
            </p>
          </div>
        </motion.div>
      )}

      {/* Book Viewer - Conditional rendering based on state */}
      <div className="h-full w-full">
        <AnimatePresence mode="wait">
          {images.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex h-full w-full items-center justify-center"
            >
              <div className="text-center max-w-md mx-auto">
                <div 
                  className="mb-6 flex justify-center"
                  style={{ color: 'var(--accent-warm)' }}
                >
                  <BookOpen size={96} strokeWidth={1.5} />
                </div>
                <h2
                  className="mb-4 text-4xl font-semibold"
                  style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}
                >
                  Your Memories Await
                </h2>
                <p className="text-lg" style={{ color: 'var(--text-secondary)' }}>
                  Upload at least 10 photos to create your memory book
                </p>
              </div>
            </motion.div>
          ) : bookState === '3d' ? (
            <motion.div
              key="3d-view"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              transition={{ duration: 0.6 }}
              className="h-full w-full"
            >
              <Book3DView onOpen={handleBookOpen} theme={theme} />
            </motion.div>
          ) : (
            <motion.div
              key="page-view"
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.6 }}
              className="h-full w-full flex items-center justify-center"
            >
              <PhotoBook
                images={images}
                theme={theme}
                onClose={handleCloseBook}
                onToggleTheme={toggleTheme}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Control Bar removed - PhotoBook component has built-in controls */}

      {/* Theme Toggle (when in 3D view) */}
      {bookState === '3d' && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          onClick={toggleTheme}
          className="fixed left-6 top-6 z-10 rounded-xl border-2 border-[var(--accent-warm)] p-3 transition-all hover:scale-105 hover:bg-[var(--accent-warm-glow)]"
          style={{ color: 'var(--accent-warm)' }}
          aria-label="Toggle theme"
        >
          {theme === 'light' ? <Moon size={24} /> : <Sun size={24} />}
        </motion.button>
      )}

      {/* Upload Your Own Button */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.4 }}
        onClick={() => setIsUploadModalOpen(true)}
        className="fixed right-6 top-6 z-10 rounded-xl border-2 border-[var(--accent-warm)] px-6 py-3 font-semibold transition-all hover:scale-105 hover:bg-[var(--accent-warm-glow)]"
        style={{ color: 'var(--accent-warm)' }}
      >
        Upload Your Photos
      </motion.button>

      {/* Upload Modal */}
      <UploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onUploadComplete={handleUploadComplete}
      />
    </main>
  )
}

export default function Home() {
  return <PhotoBookApp />
}
