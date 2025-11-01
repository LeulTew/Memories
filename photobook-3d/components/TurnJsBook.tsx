'use client'

import React, { useEffect, useRef, forwardRef, useState, useCallback } from 'react'
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react'
import type { UploadResult } from '@/types'

// TypeScript declarations for jQuery and Turn.js
declare global {
  interface Window {
    $: any
    jQuery: any
  }
}

interface TurnJsBookProps {
  images: UploadResult[]
  currentPage: number
  onPageChange: (page: number) => void
  onNavigateNext?: () => void
  onNavigatePrev?: () => void
  theme: 'light' | 'dark'
}

const TurnJsBook = forwardRef<any, TurnJsBookProps>(
  ({ images, currentPage, onPageChange, onNavigateNext, onNavigatePrev, theme }, ref) => {
    const bookRef = useRef<HTMLDivElement>(null)
    const [isReady, setIsReady] = useState(false)
    const [currentDisplayPage, setCurrentDisplayPage] = useState(0)
    const initializationRef = useRef(false)

    // Initialize Turn.js
    useEffect(() => {
      // Prevent double initialization
      if (initializationRef.current) return
      
      const initTurnJs = () => {
        if (typeof window === 'undefined' || !window.$ || !window.$.fn?.turn) {
          console.log('jQuery or Turn.js not loaded yet, retrying...')
          setTimeout(initTurnJs, 100)
          return
        }

        if (!bookRef.current || images.length === 0) return

        const $book = window.$(bookRef.current)
        
        try {
          // Check if already initialized
          if ($book.turn('is')) {
            console.log('Turn.js already initialized')
            return
          }

          initializationRef.current = true

          $book.turn({
            display: 'double',
            width: 920,
            height: 650,
            autoCenter: true,
            acceleration: true,
            gradients: true,
            duration: 1200,
            elevation: 50,
            when: {
              turning: function(event: any, page: number, pageObj: any) {
                console.log('Turning to page:', page)
              },
              turned: function(event: any, page: number, pageObj: any) {
                console.log('Turned to page:', page)
                setCurrentDisplayPage(page)
                onPageChange(page)
              },
              start: function(event: any, pageObj: any, corner: any) {
                console.log('Flip started')
              },
              end: function(event: any, pageObj: any, turned: boolean) {
                console.log('Flip ended')
              }
            }
          })

          setIsReady(true)
          console.log('Turn.js initialized successfully')
        } catch (error) {
          console.error('Error initializing Turn.js:', error)
        }
      }

      // Start initialization after a short delay
      const timer = setTimeout(initTurnJs, 500)

      return () => {
        clearTimeout(timer)
        if (bookRef.current && window.$ && window.$.fn?.turn) {
          const $book = window.$(bookRef.current)
          try {
            if ($book.turn('is')) {
              $book.turn('destroy')
              console.log('Turn.js destroyed')
            }
          } catch (error) {
            console.error('Error destroying Turn.js:', error)
          }
        }
        initializationRef.current = false
      }
    }, [images.length])

    // Navigation methods
    const flipNext = useCallback(() => {
      if (!isReady || !bookRef.current || !window.$) return false
      
      try {
        const $book = window.$(bookRef.current)
        if ($book.turn('is')) {
          $book.turn('next')
          onNavigateNext?.()
          return true
        }
      } catch (error) {
        console.error('Error flipping next:', error)
      }
      return false
    }, [isReady, onNavigateNext])

    const flipPrev = useCallback(() => {
      if (!isReady || !bookRef.current || !window.$) return false
      
      try {
        const $book = window.$(bookRef.current)
        if ($book.turn('is')) {
          $book.turn('previous')
          onNavigatePrev?.()
          return true
        }
      } catch (error) {
        console.error('Error flipping previous:', error)
      }
      return false
    }, [isReady, onNavigatePrev])

    // Expose methods via ref
    React.useImperativeHandle(
      ref,
      () => ({
        flipNext: () => {
          console.log('TurnJsBook flipNext called')
          return flipNext()
        },
        flipPrev: () => {
          console.log('TurnJsBook flipPrev called')
          return flipPrev()
        },
        getInstance: () => ({ 
          currentPage: currentDisplayPage, 
          images: images.length,
          isReady 
        })
      }),
      [flipNext, flipPrev, currentDisplayPage, images.length, isReady]
    )

    // Keyboard navigation
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          flipPrev()
        } else if (e.key === 'ArrowRight') {
          e.preventDefault()
          flipNext()
        }
      }

      window.addEventListener('keydown', handleKeyDown)
      return () => window.removeEventListener('keydown', handleKeyDown)
    }, [flipNext, flipPrev])

    if (images.length === 0) {
      return (
        <div className="flex h-full w-full items-center justify-center">
          <div className="text-center max-w-md mx-auto">
            <div className="mb-6 flex justify-center" style={{ color: 'var(--accent-warm)' }}>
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
        </div>
      )
    }

    const totalPages = images.length
    const isFirstPage = currentDisplayPage <= 1
    const isLastPage = currentDisplayPage >= totalPages

    return (
      <div className="flex h-full w-full items-center justify-center p-8 overflow-hidden">
        <div className="relative">
          {/* Turn.js Book Container */}
          <div
            ref={bookRef}
            id="flipbook"
            className="turn-book-container"
            style={{
              perspective: '2500px',
              perspectiveOrigin: 'center center',
            }}
          >
            {/* Front Cover */}
            <div className="page cover-page" style={{
              background: 'linear-gradient(135deg, #A1887F 0%, #6D4C41 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <div className="text-center">
                <h1 style={{
                  fontSize: '4rem',
                  fontWeight: 'bold',
                  color: '#FFF',
                  fontFamily: 'Georgia, serif',
                  textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
                  letterSpacing: '0.1em'
                }}>
                  MEMORIES
                </h1>
                <p style={{
                  fontSize: '1.5rem',
                  color: 'rgba(255,255,255,0.9)',
                  fontFamily: 'Georgia, serif',
                  marginTop: '1rem'
                }}>
                  Your Love Story
                </p>
              </div>
            </div>

            {/* Image Pages */}
            {images.map((image, index) => (
              <div 
                key={image.id} 
                className="page"
                style={{
                  background: '#FFFFFF',
                  padding: '30px',
                }}
              >
                <div style={{
                  width: '100%',
                  height: '100%',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <img
                    src={image.url}
                    alt={`Memory ${index + 1}`}
                    style={{
                      maxWidth: '100%',
                      maxHeight: '100%',
                      objectFit: 'contain',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                      borderRadius: '4px',
                    }}
                  />
                  <div style={{
                    position: 'absolute',
                    bottom: '10px',
                    right: '10px',
                    fontSize: '0.875rem',
                    color: 'rgba(0,0,0,0.5)',
                    fontFamily: 'Georgia, serif',
                  }}>
                    {index + 1}
                  </div>
                </div>
              </div>
            ))}

            {/* Back Cover */}
            <div className="page cover-page" style={{
              background: 'linear-gradient(135deg, #6D4C41 0%, #5D4037 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <div className="text-center">
                <p style={{
                  fontSize: '1.25rem',
                  color: 'rgba(255,255,255,0.8)',
                  fontFamily: 'Georgia, serif',
                  fontStyle: 'italic'
                }}>
                  The End of This Chapter
                </p>
              </div>
            </div>
          </div>

          {/* Navigation Buttons */}
          <div className="absolute -left-24 top-1/2 transform -translate-y-1/2 z-20">
            <button
              onClick={flipPrev}
              disabled={isFirstPage || !isReady}
              className={`p-4 rounded-full transition-all duration-300 ${
                isFirstPage || !isReady
                  ? 'opacity-30 cursor-not-allowed'
                  : 'opacity-80 hover:opacity-100 hover:scale-110'
              }`}
              style={{
                color: 'var(--accent-warm)',
                background: 'rgba(255,255,255,0.95)',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
              }}
              aria-label="Previous page"
            >
              <ChevronLeft size={36} strokeWidth={2.5} />
            </button>
          </div>

          <div className="absolute -right-24 top-1/2 transform -translate-y-1/2 z-20">
            <button
              onClick={flipNext}
              disabled={isLastPage || !isReady}
              className={`p-4 rounded-full transition-all duration-300 ${
                isLastPage || !isReady
                  ? 'opacity-30 cursor-not-allowed'
                  : 'opacity-80 hover:opacity-100 hover:scale-110'
              }`}
              style={{
                color: 'var(--accent-warm)',
                background: 'rgba(255,255,255,0.95)',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
              }}
              aria-label="Next page"
            >
              <ChevronRight size={36} strokeWidth={2.5} />
            </button>
          </div>

          {/* Instructions */}
          <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 text-center whitespace-nowrap">
            <p className="text-sm opacity-75" style={{ color: 'var(--text-secondary)' }}>
              Use arrow keys, click buttons, or drag page corners to turn pages
            </p>
          </div>
        </div>

        {/* Turn.js Specific Styles */}
        <style dangerouslySetInnerHTML={{
          __html: `
            .turn-book-container {
              box-shadow: 0 30px 60px rgba(0,0,0,0.4);
            }
            
            .page {
              width: 460px;
              height: 650px;
              background: #FFFFFF;
            }
            
            .cover-page {
              background: linear-gradient(135deg, #A1887F 0%, #6D4C41 100%);
            }
            
            /* Turn.js shadow overrides for better realism */
            .turn-page-wrapper .turn-page {
              box-shadow: 0 0 20px rgba(0,0,0,0.3);
            }
            
            .turn-page-wrapper .turn-page.hard {
              background: #A1887F !important;
            }
          `
        }} />
      </div>
    )
  }
)

TurnJsBook.displayName = 'TurnJsBook'

export default TurnJsBook
