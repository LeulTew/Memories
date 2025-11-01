'use client'

import React, { useState, useCallback, forwardRef, useEffect, useRef } from 'react'
import { BookOpen } from 'lucide-react'
import type { UploadResult } from '@/types'

interface TurnBookProps {
  images: UploadResult[]
  currentPage: number
  onPageChange: (page: number) => void
  onNavigateNext?: () => void
  onNavigatePrev?: () => void
  theme: 'light' | 'dark'
}

// Load Turn.js scripts dynamically
function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.onload = () => resolve()
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`))
    document.head.appendChild(script)
  })
}

const TurnBook = forwardRef<any, TurnBookProps>(
  ({ images, currentPage, onPageChange, onNavigateNext, onNavigatePrev, theme }, ref) => {
    const [isScriptsLoaded, setIsScriptsLoaded] = useState(false)
    const [isBookInitialized, setIsBookInitialized] = useState(false)
    const bookContainerRef = useRef<HTMLDivElement>(null)
    const turnInstanceRef = useRef<any>(null)

    // Load jQuery and Turn.js
    useEffect(() => {
      if (typeof window === 'undefined') return

      const loadScripts = async () => {
        try {
          // Check if jQuery is already loaded
          if (!(window as any).$) {
            await loadScript('https://code.jquery.com/jquery-3.7.1.min.js')
            console.log('jQuery loaded successfully')
          }

          // Check if Turn.js is already loaded
          const $ = (window as any).$
          if (!$ || !$.fn.turn) {
            await loadScript('/lib/turn.min.js')
            console.log('Turn.js loaded successfully')
          }

          setIsScriptsLoaded(true)
        } catch (error) {
          console.error('Error loading scripts:', error)
        }
      }

      loadScripts()
    }, [])

    // Initialize Turn.js when scripts are loaded
    useEffect(() => {
      if (!isScriptsLoaded || !bookContainerRef.current || images.length === 0) {
        return
      }

      const $ = (window as any).$
      if (!$ || !$.fn.turn) {
        console.error('jQuery or Turn.js not available')
        return
      }

      console.log('Initializing Turn.js with', images.length, 'images')

      // Small delay to ensure DOM is ready
      const timer = setTimeout(() => {
        try {
          const $book = $(bookContainerRef.current)
          
          const totalPages = images.length + 2 // +2 for covers
          console.log('Creating Turn.js with', totalPages, 'total pages')

          // Initialize Turn.js with basic configuration
          $book.turn({
            width: 900,
            height: 650,
            elevation: 50,
            gradients: true,
            duration: 1200,
            autoCenter: true,
            page: 1,
            pages: totalPages
          })

          // Set up event handlers using .on() method
          $book.on('turning', function(event: any, page: number, view: any) {
            console.log('Turning to page:', page)
          })

          $book.on('turned', function(event: any, page: number, view: any) {
            console.log('Turned to page:', page)
            onPageChange(page - 1) // Convert to 0-indexed
          })

          turnInstanceRef.current = $book
          setIsBookInitialized(true)
          console.log('Turn.js initialized successfully')
          console.log('TurnBook: turnInstanceRef.current set:', !!turnInstanceRef.current)
        } catch (error) {
          console.error('Error initializing Turn.js:', error)
        }
      }, 200)

      return () => {
        clearTimeout(timer)
        if (turnInstanceRef.current) {
          try {
            const $ = (window as any).$
            if ($ && turnInstanceRef.current.turn) {
              turnInstanceRef.current.turn('destroy')
            }
          } catch (e) {
            console.error('Error destroying Turn.js:', e)
          }
        }
      }
    }, [isScriptsLoaded, images.length, onPageChange])

    // Navigate to page when currentPage changes
    useEffect(() => {
      if (!isBookInitialized || !turnInstanceRef.current) {
        return
      }

      try {
        const turnPage = currentPage + 1 // Convert to 1-indexed
        const currentTurnPage = turnInstanceRef.current.turn('page')

        if (currentTurnPage !== turnPage) {
          console.log('Navigating to page:', turnPage, 'from current:', currentTurnPage)
          turnInstanceRef.current.turn('page', turnPage)
        }
      } catch (error) {
        console.error('Error navigating to page:', error)
      }
    }, [currentPage, isBookInitialized])

    // Expose navigation methods via ref
    React.useImperativeHandle(
      ref,
      () => ({
        flipNext: () => {
          console.log('TurnBook flipNext called')
          if (!turnInstanceRef.current) {
            console.warn('TurnBook: Turn.js not initialized, using fallback')
            if (onNavigateNext) {
              onNavigateNext()
              return true
            }
            return false
          }

          try {
            console.log('TurnBook: Calling turn.next()')
            turnInstanceRef.current.turn('next')
            return true
          } catch (error) {
            console.error('TurnBook: Error flipping next:', error)
            if (onNavigateNext) {
              onNavigateNext()
            }
            return false
          }
        },

        flipPrev: () => {
          console.log('TurnBook flipPrev called')
          if (!turnInstanceRef.current) {
            console.warn('TurnBook: Turn.js not initialized, using fallback')
            if (onNavigatePrev) {
              onNavigatePrev()
              return true
            }
            return false
          }

          try {
            console.log('TurnBook: Calling turn.previous()')
            turnInstanceRef.current.turn('previous')
            return true
          } catch (error) {
            console.error('TurnBook: Error flipping previous:', error)
            if (onNavigatePrev) {
              onNavigatePrev()
            }
            return false
          }
        },

        // Add debug method
        getInstance: () => turnInstanceRef.current
      }),
      [onNavigateNext, onNavigatePrev]
    )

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

    // Render book structure
    return (
      <div className="flex h-full w-full items-center justify-center p-8">
        <div
          className="relative"
          style={{
            filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.3)) drop-shadow(0 10px 20px rgba(0,0,0,0.2))',
          }}
        >
          {!isBookInitialized && (
            <div className="absolute inset-0 z-10 flex items-center justify-center">
              <div className="text-center">
                <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-[var(--accent-warm)] border-t-transparent mx-auto" />
                <p style={{ color: 'var(--text-secondary)' }}>Preparing your book...</p>
              </div>
            </div>
          )}

          <div
            ref={bookContainerRef}
            id="flipbook"
            className="book-container"
            style={{
              position: 'relative',
              width: '900px',
              height: '650px',
            }}
          >
            {/* Front Cover */}
            <div className="page" data-page="cover">
              <div
                className="relative flex h-full w-full items-center justify-center text-center p-12 overflow-hidden"
                style={{
                  background:
                    theme === 'dark'
                      ? 'linear-gradient(145deg, #5D4037 0%, #3E2723 50%, #4E342E 100%)'
                      : 'linear-gradient(145deg, #A1887F 0%, #8D6E63 50%, #6D4C41 100%)',
                  boxShadow: 'inset 2px 0 8px rgba(0,0,0,0.3), inset -2px 0 8px rgba(255,255,255,0.1)',
                }}
              >
                <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                  }}
                />
                <div className="relative z-10">
                  <div className="mb-8">
                    <h1
                      className="text-7xl font-bold tracking-wide mb-2"
                      style={{
                        fontFamily: 'var(--font-display)',
                        color: '#FFFFFF',
                        textShadow: '3px 3px 6px rgba(0,0,0,0.5), 0 0 20px rgba(255,255,255,0.1)',
                        letterSpacing: '0.1em',
                      }}
                    >
                      MEMORIES
                    </h1>
                    <div className="h-0.5 w-48 mx-auto bg-gradient-to-r from-transparent via-white to-transparent opacity-60" />
                  </div>
                  <p
                    className="text-xl tracking-widest opacity-90 font-light"
                    style={{
                      color: '#FFFFFF',
                      textShadow: '2px 2px 4px rgba(0,0,0,0.5)',
                      letterSpacing: '0.2em',
                    }}
                  >
                    A Photo Journey
                  </p>
                  <div className="absolute top-8 left-8 w-16 h-16 border-l-2 border-t-2 border-white opacity-30" />
                  <div className="absolute top-8 right-8 w-16 h-16 border-r-2 border-t-2 border-white opacity-30" />
                  <div className="absolute bottom-8 left-8 w-16 h-16 border-l-2 border-b-2 border-white opacity-30" />
                  <div className="absolute bottom-8 right-8 w-16 h-16 border-r-2 border-b-2 border-white opacity-30" />
                </div>
              </div>
            </div>

            {/* Photo Pages */}
            {images.map((image, index) => {
              const pageNumber = index + 1
              const isLeftPage = (index + 1) % 2 === 1

              return (
                <div key={`photo-${index}`} className="page" data-page={pageNumber}>
                  <div className="relative h-full w-full p-6 bg-white overflow-hidden">
                    <div className="relative h-full w-full">
                      <div
                        className="absolute inset-0 shadow-inner"
                        style={{
                          background: '#F5F5F5',
                          padding: '16px',
                        }}
                      >
                        <div className="relative h-full w-full shadow-md overflow-hidden">
                          <img
                            src={image.url}
                            alt={`Memory ${pageNumber}`}
                            className="h-full w-full object-cover"
                            loading="lazy"
                            style={{
                              filter: 'brightness(0.98) contrast(1.02)',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div
                      className={`absolute bottom-4 ${isLeftPage ? 'left-4' : 'right-4'} text-xs px-3 py-1`}
                      style={{
                        color: 'var(--text-tertiary)',
                        fontFamily: 'Georgia, serif',
                      }}
                    >
                      {pageNumber}
                    </div>

                    <div
                      className="absolute top-0 bottom-0 w-12 pointer-events-none"
                      style={{
                        [isLeftPage ? 'right' : 'left']: 0,
                        background: isLeftPage
                          ? 'linear-gradient(to left, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.05) 50%, transparent 100%)'
                          : 'linear-gradient(to right, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.05) 50%, transparent 100%)',
                      }}
                    />
                  </div>
                </div>
              )
            })}

            {/* Back Cover */}
            <div className="page" data-page="back">
              <div
                className="relative flex h-full w-full items-end justify-center text-center p-12 overflow-hidden"
                style={{
                  background:
                    theme === 'dark'
                      ? 'linear-gradient(145deg, #3E2723 0%, #5D4037 50%, #4E342E 100%)'
                      : 'linear-gradient(145deg, #6D4C41 0%, #8D6E63 50%, #A1887F 100%)',
                  boxShadow: 'inset -2px 0 8px rgba(0,0,0,0.3), inset 2px 0 8px rgba(255,255,255,0.1)',
                }}
              >
                <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                  }}
                />
                <div className="relative z-10 pb-8">
                  <p
                    className="text-lg opacity-75 tracking-wider"
                    style={{
                      color: '#FFFFFF',
                      textShadow: '2px 2px 4px rgba(0,0,0,0.5)',
                      fontStyle: 'italic',
                    }}
                  >
                    Created with love
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-center">
          <p className="text-sm opacity-75" style={{ color: 'var(--text-secondary)' }}>
            Click and drag page corners to flip • Use navigation controls
          </p>
        </div>

        <style dangerouslySetInnerHTML={{__html: `
          .page {
            width: 450px;
            height: 650px;
            background-color: white;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .book-container .even .gradient {
            background-image: linear-gradient(to left, rgba(0, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0) 100%);
          }

          .book-container .odd .gradient {
            background-image: linear-gradient(to right, rgba(0, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0) 100%);
          }
        `}} />
      </div>
    )
  }
)

TurnBook.displayName = 'TurnBook'

export default TurnBook
