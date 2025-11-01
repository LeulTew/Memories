'use client'

import React, { useState, useCallback, forwardRef, useEffect, useRef } from 'react'
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react'
import type { UploadResult } from '@/types'

interface CustomTurnBookProps {
  images: UploadResult[]
  currentPage: number
  onPageChange: (page: number) => void
  onNavigateNext?: () => void
  onNavigatePrev?: () => void
  theme: 'light' | 'dark'
}

const CustomTurnBook = forwardRef<any, CustomTurnBookProps>(
  ({ images, currentPage, onPageChange, onNavigateNext, onNavigatePrev, theme }, ref) => {
    const [isAnimating, setIsAnimating] = useState(false)
    const [animationDirection, setAnimationDirection] = useState<'next' | 'prev' | null>(null)
    const [isCurling, setIsCurling] = useState(false)
    const containerRef = useRef<HTMLDivElement>(null)
    const animationTimeoutRef = useRef<NodeJS.Timeout | null>(null)

    // Clean up on unmount
    useEffect(() => {
      return () => {
        if (animationTimeoutRef.current) {
          clearTimeout(animationTimeoutRef.current)
        }
      }
    }, [])

    const flipToNext = useCallback(() => {
      if (isAnimating || currentPage >= images.length - 1) return
      
      setIsAnimating(true)
      setIsCurling(true)
      setAnimationDirection('next')
      
      // Clear any existing timeout
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current)
      }
      
      animationTimeoutRef.current = setTimeout(() => {
        onPageChange(currentPage + 2) // Move by 2 to show next spread
        setIsAnimating(false)
        setIsCurling(false)
        setAnimationDirection(null)
        onNavigateNext?.()
        animationTimeoutRef.current = null
      }, 800)
    }, [currentPage, images.length, onPageChange, onNavigateNext, isAnimating])

    const flipToPrev = useCallback(() => {
      if (isAnimating || currentPage <= 0) return
      
      setIsAnimating(true)
      setIsCurling(true)
      setAnimationDirection('prev')
      
      // Clear any existing timeout
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current)
      }
      
      animationTimeoutRef.current = setTimeout(() => {
        onPageChange(Math.max(0, currentPage - 2)) // Move by 2 to show previous spread
        setIsAnimating(false)
        setIsCurling(false)
        setAnimationDirection(null)
        onNavigatePrev?.()
        animationTimeoutRef.current = null
      }, 800)
    }, [currentPage, onPageChange, onNavigatePrev, isAnimating])

    // Expose navigation methods via ref
    React.useImperativeHandle(
      ref,
      () => ({
        flipNext: () => {
          console.log('CustomTurnBook flipNext called')
          flipToNext()
          return true
        },
        flipPrev: () => {
          console.log('CustomTurnBook flipPrev called')
          flipToPrev()
          return true
        },
        getInstance: () => ({ currentPage, images: images.length, flipNext: flipToNext, flipPrev: flipToPrev })
      }),
      [flipToNext, flipToPrev, currentPage, images.length]
    )

    // Keyboard navigation
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          flipToPrev()
        } else if (e.key === 'ArrowRight') {
          e.preventDefault()
          flipToNext()
        }
      }

      window.addEventListener('keydown', handleKeyDown)
      return () => window.removeEventListener('keydown', handleKeyDown)
    }, [flipToNext, flipToPrev])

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

    // Calculate left and right pages for the current spread
    const leftPageIndex = currentPage
    const rightPageIndex = currentPage + 1
    const leftImage = images[leftPageIndex]
    const rightImage = images[rightPageIndex]
    
    const isLastSpread = rightPageIndex >= images.length - 1
    const isFirstSpread = currentPage <= 0

    return (
      <div className="flex h-full w-full items-center justify-center p-8 overflow-hidden">
        <div
          ref={containerRef}
          className="relative"
          style={{
            perspective: '2500px',
            perspectiveOrigin: 'center center',
          }}
        >
          {/* Book Container with 3D perspective */}
          <div
            className="relative flex items-center justify-center"
            style={{
              transformStyle: 'preserve-3d',
              filter: 'drop-shadow(0 30px 60px rgba(0,0,0,0.4))',
            }}
          >
            {/* Left Page */}
            <div
              className={`relative ${
                isAnimating && animationDirection === 'prev' ? 'page-curling-left' : ''
              }`}
              style={{
                width: '450px',
                height: '650px',
                transformStyle: 'preserve-3d',
                transformOrigin: 'right center',
                transform: 'rotateY(-2deg)',
                zIndex: isAnimating && animationDirection === 'prev' ? 15 : 5,
              }}
            >
              <div
                className="absolute inset-0 rounded-l-lg overflow-hidden"
                style={{
                  background: '#FFFFFF',
                  boxShadow: 'inset 8px 0 20px rgba(0,0,0,0.15), -10px 0 30px rgba(0,0,0,0.2)',
                  borderRight: '1px solid rgba(0,0,0,0.1)',
                }}
              >
                {/* Curl Shadow Gradient - appears during animation */}
                {isCurling && animationDirection === 'prev' && (
                  <div
                    className="absolute inset-0 pointer-events-none curl-shadow-gradient"
                    style={{
                      background: 'linear-gradient(to left, rgba(0,0,0,0.3) 0%, transparent 50%)',
                      zIndex: 5,
                    }}
                  />
                )}
                
                {/* Spine Shadow */}
                <div
                  className="absolute right-0 top-0 w-8 h-full pointer-events-none"
                  style={{
                    background: 'linear-gradient(to left, rgba(0,0,0,0.2) 0%, transparent 100%)',
                  }}
                />
                
                {/* Page Content */}
                <div className="relative h-full w-full p-6">
                  {leftImage ? (
                    <div className="relative h-full w-full overflow-hidden rounded-lg shadow-md">
                      <img
                        src={leftImage.url}
                        alt={`Memory ${leftPageIndex + 1}`}
                        className="h-full w-full object-cover"
                        style={{
                          filter: 'brightness(1.05) contrast(1.02)',
                        }}
                      />
                      
                      {/* Page number */}
                      <div
                        className="absolute bottom-3 left-3 text-sm px-2 py-1"
                        style={{
                          color: 'rgba(0,0,0,0.6)',
                          fontFamily: 'Georgia, serif',
                        }}
                      >
                        {leftPageIndex + 1}
                      </div>
                    </div>
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-gray-50 rounded-lg">
                      <p style={{ color: 'rgba(0,0,0,0.3)', fontFamily: 'Georgia, serif' }}>
                        Cover
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Center Spine */}
            <div
              className="relative"
              style={{
                width: '16px',
                height: '650px',
                background: 'linear-gradient(to right, rgba(139,69,19,0.8) 0%, rgba(101,67,33,0.9) 50%, rgba(139,69,19,0.8) 100%)',
                boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5), 0 0 30px rgba(0,0,0,0.3)',
                transform: 'translateZ(10px)',
                zIndex: 10,
              }}
            >
              {/* Spine texture lines */}
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="absolute w-full"
                  style={{
                    height: '1px',
                    background: 'rgba(0,0,0,0.2)',
                    top: `${(i + 1) * 12.5}%`,
                  }}
                />
              ))}
            </div>

            {/* Right Page */}
            <div
              className={`relative ${
                isAnimating && animationDirection === 'next' ? 'page-curling-right' : ''
              }`}
              style={{
                width: '450px',
                height: '650px',
                transformStyle: 'preserve-3d',
                transformOrigin: 'left center',
                transform: 'rotateY(2deg)',
                zIndex: isAnimating && animationDirection === 'next' ? 15 : 5,
              }}
            >
              <div
                className="absolute inset-0 rounded-r-lg overflow-hidden"
                style={{
                  background: '#FFFFFF',
                  boxShadow: 'inset -8px 0 20px rgba(0,0,0,0.15), 10px 0 30px rgba(0,0,0,0.2)',
                  borderLeft: '1px solid rgba(0,0,0,0.1)',
                }}
              >
                {/* Curl Shadow Gradient - appears during animation */}
                {isCurling && animationDirection === 'next' && (
                  <div
                    className="absolute inset-0 pointer-events-none curl-shadow-gradient"
                    style={{
                      background: 'linear-gradient(to right, rgba(0,0,0,0.3) 0%, transparent 50%)',
                      zIndex: 5,
                    }}
                  />
                )}
                
                {/* Spine Shadow */}
                <div
                  className="absolute left-0 top-0 w-8 h-full pointer-events-none"
                  style={{
                    background: 'linear-gradient(to right, rgba(0,0,0,0.2) 0%, transparent 100%)',
                  }}
                />
                
                {/* Page Content */}
                <div className="relative h-full w-full p-6">
                  {rightImage ? (
                    <div className="relative h-full w-full overflow-hidden rounded-lg shadow-md">
                      <img
                        src={rightImage.url}
                        alt={`Memory ${rightPageIndex + 1}`}
                        className="h-full w-full object-cover"
                        style={{
                          filter: 'brightness(1.05) contrast(1.02)',
                        }}
                      />
                      
                      {/* Page number */}
                      <div
                        className="absolute bottom-3 right-3 text-sm px-2 py-1"
                        style={{
                          color: 'rgba(0,0,0,0.6)',
                          fontFamily: 'Georgia, serif',
                        }}
                      >
                        {rightPageIndex + 1}
                      </div>
                    </div>
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-gray-50 rounded-lg">
                      <p style={{ color: 'rgba(0,0,0,0.3)', fontFamily: 'Georgia, serif' }}>
                        End
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="absolute -left-24 top-1/2 transform -translate-y-1/2 z-20">
              <button
                onClick={flipToPrev}
                disabled={isFirstSpread || isAnimating}
                className={`p-4 rounded-full transition-all duration-300 ${
                  isFirstSpread || isAnimating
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
                onClick={flipToNext}
                disabled={isLastSpread || isAnimating}
                className={`p-4 rounded-full transition-all duration-300 ${
                  isLastSpread || isAnimating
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
          </div>

          {/* Instructions */}
          <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 text-center whitespace-nowrap">
            <p className="text-sm opacity-75" style={{ color: 'var(--text-secondary)' }}>
              Use ← → arrow keys or click buttons to turn pages
            </p>
          </div>
        </div>

        {/* Enhanced CSS for realistic paper-curl animations */}
        <style dangerouslySetInnerHTML={{
          __html: `
            /* Right page curl animation - curls from right edge (spine on left) */
            @keyframes pageCurlRight {
              0% {
                transform: rotateY(2deg) translateZ(0) scale(1);
                box-shadow: inset -8px 0 20px rgba(0,0,0,0.15), 10px 0 30px rgba(0,0,0,0.2);
              }
              15% {
                /* Corner lift - page starts to peel */
                transform: rotateY(-5deg) translateZ(15px) translateX(-5px) scale(1.02);
                box-shadow: inset -8px 0 20px rgba(0,0,0,0.2), 15px 5px 35px rgba(0,0,0,0.35);
              }
              35% {
                /* Page curling more, creating 3D curl effect */
                transform: rotateY(-45deg) translateZ(40px) translateX(-15px) scale(1.03);
                box-shadow: inset -15px 0 30px rgba(0,0,0,0.3), 25px 10px 50px rgba(0,0,0,0.45);
              }
              50% {
                /* Peak curl - page is perpendicular (maximum 3D depth) */
                transform: rotateY(-90deg) translateZ(50px) translateX(-20px) scale(1.04);
                box-shadow: inset -20px 0 40px rgba(0,0,0,0.4), 35px 15px 60px rgba(0,0,0,0.5);
              }
              65% {
                /* Page passing vertical, continuing flip */
                transform: rotateY(-135deg) translateZ(40px) translateX(-15px) scale(1.03);
                box-shadow: inset -15px 0 30px rgba(0,0,0,0.3), 25px 10px 50px rgba(0,0,0,0.4);
              }
              85% {
                /* Page almost flipped, curl releasing */
                transform: rotateY(-175deg) translateZ(15px) translateX(-5px) scale(1.01);
                box-shadow: inset -8px 0 20px rgba(0,0,0,0.2), 12px 5px 35px rgba(0,0,0,0.3);
              }
              100% {
                /* Page fully flipped and flat */
                transform: rotateY(-180deg) translateZ(0) translateX(0) scale(1);
                box-shadow: inset -8px 0 20px rgba(0,0,0,0.15), 10px 0 30px rgba(0,0,0,0.2);
              }
            }

            /* Left page curl animation - curls from left edge (spine on right) */
            @keyframes pageCurlLeft {
              0% {
                transform: rotateY(-2deg) translateZ(0) scale(1);
                box-shadow: inset 8px 0 20px rgba(0,0,0,0.15), -10px 0 30px rgba(0,0,0,0.2);
              }
              15% {
                /* Corner lift - page starts to peel */
                transform: rotateY(5deg) translateZ(15px) translateX(5px) scale(1.02);
                box-shadow: inset 8px 0 20px rgba(0,0,0,0.2), -15px 5px 35px rgba(0,0,0,0.35);
              }
              35% {
                /* Page curling more, creating 3D curl effect */
                transform: rotateY(45deg) translateZ(40px) translateX(15px) scale(1.03);
                box-shadow: inset 15px 0 30px rgba(0,0,0,0.3), -25px 10px 50px rgba(0,0,0,0.45);
              }
              50% {
                /* Peak curl - page is perpendicular (maximum 3D depth) */
                transform: rotateY(90deg) translateZ(50px) translateX(20px) scale(1.04);
                box-shadow: inset 20px 0 40px rgba(0,0,0,0.4), -35px 15px 60px rgba(0,0,0,0.5);
              }
              65% {
                /* Page passing vertical, continuing flip */
                transform: rotateY(135deg) translateZ(40px) translateX(15px) scale(1.03);
                box-shadow: inset 15px 0 30px rgba(0,0,0,0.3), -25px 10px 50px rgba(0,0,0,0.4);
              }
              85% {
                /* Page almost flipped, curl releasing */
                transform: rotateY(175deg) translateZ(15px) translateX(5px) scale(1.01);
                box-shadow: inset 8px 0 20px rgba(0,0,0,0.2), -12px 5px 35px rgba(0,0,0,0.3);
              }
              100% {
                /* Page fully flipped and flat */
                transform: rotateY(180deg) translateZ(0) translateX(0) scale(1);
                box-shadow: inset 8px 0 20px rgba(0,0,0,0.15), -10px 0 30px rgba(0,0,0,0.2);
              }
            }

            /* Curl shadow gradient animation - fades in/out during curl */
            @keyframes curlShadowFade {
              0% { opacity: 0; }
              25% { opacity: 0.3; }
              50% { opacity: 0.6; }
              75% { opacity: 0.3; }
              100% { opacity: 0; }
            }

            /* Apply curl animation to right page */
            .page-curling-right {
              animation: pageCurlRight 0.8s cubic-bezier(0.45, 0.05, 0.55, 0.95);
              animation-fill-mode: forwards;
            }

            /* Apply curl animation to left page */
            .page-curling-left {
              animation: pageCurlLeft 0.8s cubic-bezier(0.45, 0.05, 0.55, 0.95);
              animation-fill-mode: forwards;
            }

            /* Animate curl shadow gradient */
            .curl-shadow-gradient {
              animation: curlShadowFade 0.8s ease-in-out;
            }
          `
        }} />
      </div>
    )
  }
)

CustomTurnBook.displayName = 'CustomTurnBook'

export default CustomTurnBook
