'use client'

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import HTMLFlipBook from 'react-pageflip'
import { Moon, Sun } from 'lucide-react'
import type { UploadResult } from '@/types'

const PRELOAD_PAGES = Number.MAX_SAFE_INTEGER
const BOOK_BASE_WIDTH = 760
const BOOK_BASE_HEIGHT = 960
const BOOK_ASPECT_RATIO = BOOK_BASE_HEIGHT / BOOK_BASE_WIDTH
const BOOK_MIN_WIDTH = 360
const BOOK_MAX_WIDTH = 940
const BOOK_MIN_HEIGHT = 520
const BOOK_MAX_HEIGHT = 1180

type PageKind = 'front-cover' | 'back-cover' | 'image' | 'blank'

interface PhotoBookProps {
  images: UploadResult[]
  theme: 'light' | 'dark'
  onClose?: () => void
  onToggleTheme: () => void
}

interface PageState {
  id: number
  type: PageKind
  loaded: boolean
}

const createPageStates = (imageSlots: (string | null)[]): PageState[] => {
  const total = imageSlots.length + 2
  return Array.from({ length: total }, (_, index) => {
    if (index === 0) {
      return { id: index + 1, type: 'front-cover', loaded: true }
    }
    if (index === total - 1) {
      return { id: index + 1, type: 'back-cover', loaded: true }
    }
    const slot = imageSlots[index - 1]
    const preload = index < PRELOAD_PAGES
    if (slot) {
      return { id: index + 1, type: 'image', loaded: preload }
    }
    return { id: index + 1, type: 'blank', loaded: true }
  })
}

export default function PhotoBook({ images, theme, onClose, onToggleTheme }: PhotoBookProps) {
  const bookRef = useRef<any>(null)
  const pageInputRef = useRef<HTMLInputElement>(null)
  const bookWrapperRef = useRef<HTMLDivElement>(null)
  const pendingLoads = useRef<Set<number>>(new Set())
  const activeImages = useRef<Set<HTMLImageElement>>(new Set())
  const [bookSize, setBookSize] = useState(() => ({
    width: BOOK_BASE_WIDTH,
    height: BOOK_BASE_HEIGHT,
  }))

  const imageSlots = useMemo<(string | null)[]>(() => {
    const urls = images.map((img) => img.url)
    if (urls.length % 2 !== 0) {
      return [...urls, null]
    }
    return urls
  }, [images])

  const [pages, setPages] = useState<PageState[]>(() => createPageStates(imageSlots))

  const adjustImagePlacement = useCallback((img: HTMLImageElement) => {
    if (!img.isConnected) return

    const container = img.closest('.page-content') as HTMLElement | null
    if (!container) return

    const rect = container.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) {
      const attempts = Number(img.dataset.adjustAttempts ?? '0')
      if (attempts < 24) {
        img.dataset.adjustAttempts = String(attempts + 1)
        requestAnimationFrame(() => adjustImagePlacement(img))
      }
      return
    }
    delete img.dataset.adjustAttempts

    const naturalWidth = img.naturalWidth
    const naturalHeight = img.naturalHeight
    if (!naturalWidth || !naturalHeight) return

    img.style.maxWidth = 'none'
    img.style.maxHeight = 'none'
    img.style.width = `${naturalWidth}px`
    img.style.height = `${naturalHeight}px`
    img.style.transformOrigin = 'center'
    img.style.willChange = 'transform'

    const aspectRatio = naturalHeight === 0 ? 1 : naturalWidth / naturalHeight
    if (aspectRatio > 1.05) {
      const rotatedWidth = naturalHeight
      const rotatedHeight = naturalWidth
      const baseScale = Math.min(rect.width / rotatedWidth, rect.height / rotatedHeight)
      const clampedScale = baseScale > 0 ? baseScale : 1
      img.style.transform = `rotate(90deg) scale(${clampedScale})`
    } else {
      const baseScale = Math.min(rect.width / naturalWidth, rect.height / naturalHeight)
      const clampedScale = baseScale > 0 ? baseScale : 1
      img.style.transform = `scale(${clampedScale})`
    }
  }, [])

  const updateFlipDimensions = useCallback(() => {
    const pf = bookRef.current?.pageFlip?.()
    if (!pf) return
    try {
      pf.update()
    } catch {
      /* ignore */
    }
    activeImages.current.forEach((img) => adjustImagePlacement(img))
  }, [adjustImagePlacement])

  const triggerSyntheticResize = useCallback(() => {
    if (typeof window === 'undefined') return
    window.dispatchEvent(new Event('resize'))
  }, [])

  const recalcBookSize = useCallback(() => {
    if (typeof window === 'undefined') return

    const wrapper = bookWrapperRef.current
    const containerWidth = wrapper?.clientWidth ?? window.innerWidth * 0.94
    const viewportHeight = window.innerHeight || BOOK_BASE_HEIGHT
    const maxHeightByViewport = Math.max(BOOK_MIN_HEIGHT, viewportHeight - 160)
    const allowedMaxHeight = Math.min(BOOK_MAX_HEIGHT, maxHeightByViewport)

    let nextWidth = Math.min(Math.max(containerWidth, BOOK_MIN_WIDTH), BOOK_MAX_WIDTH)
    let nextHeight = nextWidth * BOOK_ASPECT_RATIO

    if (nextHeight > allowedMaxHeight) {
      nextHeight = allowedMaxHeight
      nextWidth = nextHeight / BOOK_ASPECT_RATIO
    } else if (nextHeight < BOOK_MIN_HEIGHT) {
      nextHeight = BOOK_MIN_HEIGHT
      nextWidth = nextHeight / BOOK_ASPECT_RATIO
    }

    if (nextWidth > BOOK_MAX_WIDTH) {
      nextWidth = BOOK_MAX_WIDTH
      nextHeight = nextWidth * BOOK_ASPECT_RATIO
    }
    if (nextWidth < BOOK_MIN_WIDTH) {
      nextWidth = BOOK_MIN_WIDTH
      nextHeight = nextWidth * BOOK_ASPECT_RATIO
    }

    nextWidth = Math.round(nextWidth)
    nextHeight = Math.round(Math.max(BOOK_MIN_HEIGHT, Math.min(nextHeight, BOOK_MAX_HEIGHT)))

    setBookSize((prev) => {
      if (prev.width === nextWidth && prev.height === nextHeight) {
        return prev
      }
      return { width: nextWidth, height: nextHeight }
    })
  }, [])

  useEffect(() => {
    setPages(createPageStates(imageSlots))
    pendingLoads.current.clear()
    activeImages.current.clear()

    recalcBookSize()

    const pf = bookRef.current?.pageFlip?.()
    if (pf) {
      updateFlipDimensions()
      try {
        pf.flip(0, 'hard')
      } catch {
        /* ignore */
      }
    }
    triggerSyntheticResize()
    if (pageInputRef.current) {
      pageInputRef.current.value = '1'
    }
  }, [imageSlots, recalcBookSize, triggerSyntheticResize, updateFlipDimensions])

  useEffect(() => {
    const handleResize = () => {
      recalcBookSize()
      updateFlipDimensions()
    }

    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
    }
  }, [recalcBookSize, updateFlipDimensions])

  const totalPages = pages.length

  const scheduleLoad = useCallback(
    (index: number) => {
      if (index <= 0 || index >= totalPages - 1) return
      if (!imageSlots[index - 1]) return
      if (pendingLoads.current.has(index)) return

      let shouldSchedule = false

      setPages((prev) => {
        const page = prev[index]
        if (!page || page.type !== 'image' || page.loaded) {
          return prev
        }
        const next = [...prev]
        pendingLoads.current.add(index)
        shouldSchedule = true
        return next
      })

      if (!shouldSchedule) return

      setTimeout(() => {
        setPages((prev) => {
          const page = prev[index]
          pendingLoads.current.delete(index)
          if (!page || page.type !== 'image' || page.loaded) {
            return prev
          }
          const next = [...prev]
          next[index] = { ...page, loaded: true }
          return next
        })
      }, 350 + Math.random() * 250)
    },
    [imageSlots, totalPages]
  )

  const handleFlip = useCallback(
    (pageIndex: number) => {
      ;[pageIndex - 1, pageIndex, pageIndex + 1].forEach((index) => {
        scheduleLoad(index)
      })

      if (pageInputRef.current) {
        pageInputRef.current.value = String(pageIndex + 1)
      }
    },
    [scheduleLoad]
  )

  useEffect(() => {
    handleFlip(0)
  }, [handleFlip])

  useLayoutEffect(() => {
    recalcBookSize()
    updateFlipDimensions()
  }, [recalcBookSize, updateFlipDimensions])

  useEffect(() => {
    const timers = [
      setTimeout(() => {
        recalcBookSize()
        updateFlipDimensions()
        triggerSyntheticResize()
      }, 120),
      setTimeout(() => {
        recalcBookSize()
        updateFlipDimensions()
        triggerSyntheticResize()
      }, 360),
    ]
    return () => {
      timers.forEach((id) => clearTimeout(id))
    }
  }, [recalcBookSize, triggerSyntheticResize, updateFlipDimensions])

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return
    const element = bookWrapperRef.current
    if (!element) return

    const observer = new ResizeObserver(() => {
      recalcBookSize()
      updateFlipDimensions()
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
    }
  }, [recalcBookSize, updateFlipDimensions])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      updateFlipDimensions()
    })
    return () => cancelAnimationFrame(frame)
  }, [bookSize, updateFlipDimensions])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = ((e.target as HTMLElement | null)?.tagName || '').toLowerCase()
      if (tag === 'input') return
      try {
        const pf = bookRef.current?.pageFlip?.()
        if (!pf) return
        if (e.key === 'ArrowLeft') pf.flipPrev()
        else if (e.key === 'ArrowRight') pf.flipNext()
      } catch {
        /* ignore */
      }
    }

    function onEnter(e: KeyboardEvent) {
      if (e.key !== 'Enter') return
      if (!pageInputRef.current) return
      const val = parseInt(pageInputRef.current.value, 10)
      if (!Number.isFinite(val)) return
      const pageIndex = Math.max(0, Math.min(totalPages - 1, val - 1))
      const pf = bookRef.current?.pageFlip?.()
      if (pf) pf.flip(pageIndex)
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('keydown', onEnter)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keydown', onEnter)
    }
  }, [totalPages])

  useEffect(() => {
    const activeSet = activeImages.current
    const pendingSet = pendingLoads.current
    return () => {
      activeSet.clear()
      pendingSet.clear()
    }
  }, [])

  const next = () => {
    const pf = bookRef.current?.pageFlip?.()
    if (pf) pf.flipNext()
  }

  const prev = () => {
    const pf = bookRef.current?.pageFlip?.()
    if (pf) pf.flipPrev()
  }

  const goTo = (pageNum: number) => {
    const pf = bookRef.current?.pageFlip?.()
    if (pf) pf.flip(pageNum)
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: 'clamp(16px, 4vw, 32px)',
        background: 'var(--bg-gradient-depth)',
        minHeight: '100vh',
        position: 'relative',
        justifyContent: 'center',
      }}
    >
      <style>{`
        .book-wrap {
          width: min(96vw, 1400px);
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .page {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-sizing: border-box;
          padding: 24px;
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.06);
          border-radius: 0;
          overflow: hidden;
        }
        .page--cover {
          padding: 28px;
        }
        .page--left {
          border-top-left-radius: 18px;
          border-bottom-left-radius: 18px;
        }
        .page--right {
          border-top-right-radius: 18px;
          border-bottom-right-radius: 18px;
        }
        .page--front-cover {
          border-radius: 0 20px 20px 0;
        }
        .page--back-cover {
          border-radius: 20px 0 0 20px;
        }
        .page-content {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
        }
        .page-image {
          border-radius: 0;
          filter: drop-shadow(0 18px 32px rgba(0, 0, 0, 0.22));
        }
        .page--left .page-image {
          border-top-left-radius: 18px;
          border-bottom-left-radius: 18px;
        }
        .page--right .page-image {
          border-top-right-radius: 18px;
          border-bottom-right-radius: 18px;
        }
        .page--front-cover .page-image,
        .page--back-cover .page-image {
          border-radius: inherit;
        }
        .blank-page {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: var(--text-tertiary, #888);
          font-size: clamp(16px, 2vw, 20px);
        }
        .close-button,
        .theme-toggle {
          position: absolute;
          top: 20px;
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(10px);
          border: none;
          border-radius: 50%;
          width: 48px;
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
          color: var(--accent-warm);
          font-size: 24px;
          transition: transform 0.3s ease, background 0.3s ease;
          z-index: 1000;
        }
        .close-button:hover,
        .theme-toggle:hover {
          transform: scale(1.1);
          background: rgba(255, 107, 74, 0.12);
        }
        .close-button {
          right: 20px;
        }
        .theme-toggle {
          left: 20px;
        }
        .cover {
          background: linear-gradient(135deg, rgba(255, 107, 74, 0.9) 0%, rgba(255, 140, 102, 0.92) 45%, rgba(255, 107, 74, 0.8) 100%);
          color: #fff;
          font-size: clamp(32px, 5vw, 46px);
          font-family: var(--font-display, 'Outfit'), 'Inter', sans-serif;
          font-weight: 600;
          text-align: center;
          letter-spacing: 0.02em;
          display: flex;
          align-items: center;
          justify-content: center;
        }
      `}</style>

      {onClose && (
        <button onClick={onClose} className="close-button" aria-label="Close book">
          ×
        </button>
      )}

      <button onClick={onToggleTheme} className="theme-toggle" aria-label="Toggle theme">
        {theme === 'light' ? <Moon size={22} /> : <Sun size={22} />}
      </button>

      <div ref={bookWrapperRef} className="book-wrap">
        <HTMLFlipBook
          width={bookSize.width}
          height={bookSize.height}
          minWidth={BOOK_MIN_WIDTH}
          minHeight={BOOK_MIN_HEIGHT}
          maxWidth={BOOK_MAX_WIDTH}
          maxHeight={BOOK_MAX_HEIGHT}
          ref={bookRef}
          onFlip={(e: any) => handleFlip(e.data)}
          showCover={true}
          size="stretch"
          maxShadowOpacity={0.5}
          mobileScrollSupport={true}
          {...({} as any)}
        >
          {pages.map((page, index) => {
            const imageSrc = index > 0 && index < totalPages - 1 ? imageSlots[index - 1] : null
            const classes = ['page']
            if (page.type === 'front-cover') {
              classes.push('page--cover', 'page--front-cover', 'cover')
            } else if (page.type === 'back-cover') {
              classes.push('page--cover', 'page--back-cover', 'cover')
            } else if (index % 2 === 1) {
              classes.push('page--left')
            } else {
              classes.push('page--right')
            }

            return (
              <div key={page.id} className={classes.join(' ')}>
                {page.type === 'front-cover' && (
                  <div className="page-content">
                    <div>
                      <div>Memories</div>
                      <div style={{ fontSize: 'clamp(18px, 3vw, 24px)', marginTop: '12px', fontWeight: 400 }}>
                        Open to relive the moments
                      </div>
                    </div>
                  </div>
                )}

                {page.type === 'back-cover' && (
                  <div className="page-content">
                    <div>
                      <div>Our Story</div>
                      <div style={{ fontSize: 'clamp(16px, 2.5vw, 22px)', marginTop: '12px', fontWeight: 400 }}>
                        Until the next chapter
                      </div>
                    </div>
                  </div>
                )}

                {page.type === 'image' && (
                  <div className="page-content">
                    {imageSrc ? (
                      <img
                        src={imageSrc}
                        alt={`Page ${index}`}
                        className="page-image"
                        onLoad={(event) => {
                          const img = event.currentTarget
                          activeImages.current.add(img)
                          requestAnimationFrame(() => {
                            adjustImagePlacement(img)
                            requestAnimationFrame(() => updateFlipDimensions())
                          })
                          setTimeout(() => {
                            if (!img.isConnected) return
                            adjustImagePlacement(img)
                            updateFlipDimensions()
                          }, 450)
                        }}
                      />
                    ) : (
                      <div className="blank-page">
                        <span>Image unavailable</span>
                      </div>
                    )}
                  </div>
                )}

                {page.type === 'blank' && (
                  <div className="page-content">
                    <div className="blank-page">
                      <span>Reserved for your next memory</span>
                      <span style={{ fontSize: 'clamp(12px, 2vw, 16px)' }}>
                        Upload one more photo to fill this spread
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </HTMLFlipBook>
      </div>

      <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
        <button onClick={prev}>Prev</button>
        <button onClick={next}>Next</button>

        <label style={{ marginLeft: 12 }} htmlFor="page-number">
          Page:
        </label>
        <input id="page-number" ref={pageInputRef} defaultValue="1" style={{ width: 60, marginLeft: 6 }} />
        <span style={{ marginLeft: 6 }}>of {totalPages}</span>
        <button
          style={{ marginLeft: 8 }}
          onClick={() => {
            const val = parseInt(pageInputRef.current?.value || '1', 10)
            if (!Number.isFinite(val)) return
            goTo(Math.max(0, Math.min(totalPages - 1, val - 1)))
          }}
        >
          Go
        </button>
      </div>
    </div>
  )
}
