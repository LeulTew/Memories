'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Upload as UploadIcon } from 'lucide-react'
import dynamic from 'next/dynamic'
import { ThemeProvider, useTheme } from '@/components/ThemeProvider'
import UploadModal from '@/components/UploadModal'
import ControlBar from '@/components/ControlBar'
import type { UploadResult } from '@/types'

// Dynamically import TurnBook to avoid SSR issues
const TurnBook = dynamic(() => import('@/components/TurnBook'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="text-center">
        <div
          className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[var(--accent-warm)] border-t-transparent mx-auto"
        />
        <p style={{ color: 'var(--text-secondary)' }}>
          Preparing your memory book...
        </p>
      </div>
    </div>
  ),
})

// Demo images for showcase
const DEMO_IMAGES: UploadResult[] = [
  { id: '1', url: '/demo/romantic_couple_forehead_kiss_autumn_park.jpg', storagePath: 'demo/1.jpg', pageOrder: 0, filename: 'photo1.jpg' },
  { id: '2', url: '/demo/happy_couple_piggyback_ride_outdoor_romantic.jpg', storagePath: 'demo/2.jpg', pageOrder: 1, filename: 'photo2.jpg' },
  { id: '3', url: '/demo/professional_couple_portrait_eiffel_tower_paris.jpg', storagePath: 'demo/3.jpg', pageOrder: 2, filename: 'photo3.jpg' },
  { id: '4', url: '/demo/romantic_couple_sunset_beach_silhouette.jpg', storagePath: 'demo/4.jpg', pageOrder: 3, filename: 'photo4.jpg' },
  { id: '5', url: '/demo/romantic_couple_nature_outdoor_photo.jpg', storagePath: 'demo/5.jpg', pageOrder: 4, filename: 'photo5.jpg' },
  { id: '6', url: '/demo/joyful-couple-professional-outdoor-portrait-photo-book.jpg', storagePath: 'demo/6.jpg', pageOrder: 5, filename: 'photo6.jpg' },
  { id: '7', url: '/demo/romantic_couple_nature_golden_hour.jpg', storagePath: 'demo/7.jpg', pageOrder: 6, filename: 'photo7.jpg' },
  { id: '8', url: '/demo/happy_romantic_couple_hugging_outdoor_portrait.jpg', storagePath: 'demo/8.jpg', pageOrder: 7, filename: 'photo8.jpg' },
  { id: '9', url: '/demo/intimate_couple_portrait_yellow_rose_photography.jpg', storagePath: 'demo/9.jpg', pageOrder: 8, filename: 'photo9.jpg' },
  { id: '10', url: '/demo/professional_couple_winter_engagement_portrait.jpg', storagePath: 'demo/10.jpg', pageOrder: 9, filename: 'photo10.jpg' },
  { id: '11', url: '/demo/romantic-couple-silhouette-rain-backlight.jpg', storagePath: 'demo/11.jpg', pageOrder: 10, filename: 'photo11.jpg' },
  { id: '12', url: '/demo/romantic_couple_sunset_starry_sky_beach_love_story.jpg', storagePath: 'demo/12.jpg', pageOrder: 11, filename: 'photo12.jpg' },
]

function PhotoBookApp() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [images, setImages] = useState<UploadResult[]>(DEMO_IMAGES) // Start with demo images
  const [albumId, setAlbumId] = useState<string | null>('demo-album')
  const [sessionId, setSessionId] = useState<string | null>('demo-session')
  const [currentPage, setCurrentPage] = useState(0)
  const [showDemoNotice, setShowDemoNotice] = useState(true)
  const bookRef = useRef<any>(null)

  // For react-pageflip: each page is individual, plus front/back covers
  const totalPages = images.length + 2 // +2 for front and back covers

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
  }

  const handlePageChange = (pageNumber: number) => {
    console.log('Page changed to:', pageNumber, 'Total pages:', totalPages)
    setCurrentPage(pageNumber)
  }

  // ENHANCED NAVIGATION WITH FALLBACK LOGIC
  const handlePreviousPage = () => {
    console.log('Previous page button clicked. Current page:', currentPage)
    
    // Multiple readiness checks
    const isBookReady = bookRef.current?.isReady?.() || false
    const hasPageFlip = !!bookRef.current?.pageFlip
    
    if (!isBookReady) {
      console.log('Book not ready via isReady(), trying alternative checks...')
      
      // Fallback: Check if pageFlip method exists and is functional
      if (!hasPageFlip) {
        console.log('Book not ready: pageFlip method not available')
        return
      }
      
      // Try to use pageFlip anyway - it might work even if isReady returns false
      try {
        const pageFlipInstance = bookRef.current.pageFlip()
        if (pageFlipInstance?.flipPrev) {
          console.log('Using fallback navigation - book may not be fully ready but trying anyway')
          pageFlipInstance.flipPrev()
          return
        }
      } catch (error) {
        console.error('Fallback navigation failed:', error)
        return
      }
    }
    
    // Original navigation logic
    if (bookRef.current?.pageFlip) {
      try {
        const pageFlipInstance = bookRef.current.pageFlip()
        if (pageFlipInstance?.flipPrev) {
          pageFlipInstance.flipPrev()
          console.log('flipPrev() called successfully')
        } else {
          console.error('flipPrev method not available on pageFlip instance')
        }
      } catch (error) {
        console.error('Error calling flipPrev():', error)
      }
    } else {
      console.error('bookRef.current or pageFlip() not available')
    }
  }

  const handleNextPage = () => {
    console.log('Next page button clicked. Current page:', currentPage, 'Total pages:', totalPages)
    
    // Multiple readiness checks
    const isBookReady = bookRef.current?.isReady?.() || false
    const hasPageFlip = !!bookRef.current?.pageFlip
    
    if (!isBookReady) {
      console.log('Book not ready via isReady(), trying alternative checks...')
      
      // Fallback: Check if pageFlip method exists and is functional
      if (!hasPageFlip) {
        console.log('Book not ready: pageFlip method not available')
        return
      }
      
      // Try to use pageFlip anyway
      try {
        const pageFlipInstance = bookRef.current.pageFlip()
        if (pageFlipInstance?.flipNext) {
          console.log('Using fallback navigation - book may not be fully ready but trying anyway')
          pageFlipInstance.flipNext()
          return
        }
      } catch (error) {
        console.error('Fallback navigation failed:', error)
        return
      }
    }
    
    // Original navigation logic
    if (bookRef.current?.pageFlip) {
      try {
        const pageFlipInstance = bookRef.current.pageFlip()
        if (pageFlipInstance?.flipNext) {
          pageFlipInstance.flipNext()
          console.log('flipNext() called successfully')
        } else {
          console.error('flipNext method not available on pageFlip instance')
        }
      } catch (error) {
        console.error('Error calling flipNext():', error)
      }
    } else {
      console.error('bookRef.current or pageFlip() not available')
    }
  }

  const handleZoomIn = () => {
    // Zoom functionality can be handled by the book component
    if (bookRef.current?.pageFlip) {
      // Could implement zoom here if needed
      console.log('Zoom in requested')
    }
  }

  const handleZoomOut = () => {
    // Zoom functionality can be handled by the book component  
    if (bookRef.current?.pageFlip) {
      // Could implement zoom here if needed
      console.log('Zoom out requested')
    }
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

      {/* Book Viewer */}
      <div className="h-full w-full">
        <TurnBook 
          ref={bookRef}
          images={images} 
          currentPage={currentPage} 
          onPageChange={handlePageChange} 
          theme={theme} 
        />
      </div>

      {/* Control Bar (when images loaded) */}
      {images.length > 0 && (
        <ControlBar
          currentPage={currentPage}
          totalPages={totalPages}
          onPreviousPage={handlePreviousPage}
          onNextPage={handleNextPage}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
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
