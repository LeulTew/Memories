'use client'

import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Sun, Moon, BookOpen } from 'lucide-react'
import { motion } from 'framer-motion'

interface ControlBarProps {
  currentPage: number
  totalPages: number
  onPreviousPage: () => void
  onNextPage: () => void
  onZoomIn: () => void
  onZoomOut: () => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  onCloseBook?: () => void
}

export default function ControlBar({
  currentPage,
  totalPages,
  onPreviousPage,
  onNextPage,
  onZoomIn,
  onZoomOut,
  theme,
  onToggleTheme,
  onCloseBook,
}: ControlBarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.4 }}
      className="fixed bottom-6 left-1/2 z-10 -translate-x-1/2"
    >
      <div
        className="flex items-center gap-4 rounded-full border px-6 py-3 backdrop-blur-xl"
        style={{
          background: theme === 'light' 
            ? 'rgba(255, 255, 255, 0.85)' 
            : 'rgba(26, 26, 26, 0.90)',
          border: `1px solid ${theme === 'light' ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.08)'}`,
          boxShadow: 'var(--shadow-md)',
        }}
      >
        {/* Previous Page */}
        <button
          onClick={onPreviousPage}
          disabled={currentPage === 0}
          className="rounded-xl p-2 transition-all hover:scale-110 hover:bg-[var(--accent-warm-glow)] disabled:opacity-30 disabled:hover:scale-100"
          aria-label="Previous page"
        >
          <ChevronLeft size={24} style={{ color: 'var(--text-secondary)' }} />
        </button>

        {/* Page Indicator */}
        <div className="min-w-[100px] text-center">
          <span
            className="text-sm font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Page {currentPage + 1} / {totalPages}
          </span>
        </div>

        {/* Next Page */}
        <button
          onClick={onNextPage}
          disabled={currentPage >= totalPages - 1}
          className="rounded-xl p-2 transition-all hover:scale-110 hover:bg-[var(--accent-warm-glow)] disabled:opacity-30 disabled:hover:scale-100"
          aria-label="Next page"
        >
          <ChevronRight size={24} style={{ color: 'var(--text-secondary)' }} />
        </button>

        {/* Divider */}
        <div
          className="h-6 w-px"
          style={{ background: 'var(--text-tertiary)', opacity: 0.3 }}
        />

        {/* Zoom Out */}
        <button
          onClick={onZoomOut}
          className="rounded-xl p-2 transition-all hover:scale-110 hover:bg-[var(--accent-warm-glow)]"
          aria-label="Zoom out"
        >
          <ZoomOut size={24} style={{ color: 'var(--text-secondary)' }} />
        </button>

        {/* Zoom In */}
        <button
          onClick={onZoomIn}
          className="rounded-xl p-2 transition-all hover:scale-110 hover:bg-[var(--accent-warm-glow)]"
          aria-label="Zoom in"
        >
          <ZoomIn size={24} style={{ color: 'var(--text-secondary)' }} />
        </button>

        {/* Divider */}
        <div
          className="h-6 w-px"
          style={{ background: 'var(--text-tertiary)', opacity: 0.3 }}
        />

        {/* Close Book Button */}
        {onCloseBook && (
          <button
            onClick={onCloseBook}
            className="rounded-xl p-2 transition-all hover:scale-110 hover:bg-[var(--accent-warm-glow)]"
            aria-label="Close book"
            title="Return to 3D view"
          >
            <BookOpen size={24} style={{ color: 'var(--text-secondary)' }} />
          </button>
        )}

        {/* Divider */}
        <div
          className="h-6 w-px"
          style={{ background: 'var(--text-tertiary)', opacity: 0.3 }}
        />

        {/* Theme Toggle */}
        <button
          onClick={onToggleTheme}
          className="rounded-xl p-2 transition-all hover:scale-110 hover:bg-[var(--accent-warm-glow)]"
          aria-label="Toggle theme"
        >
          {theme === 'light' ? (
            <Moon size={24} style={{ color: 'var(--text-secondary)' }} />
          ) : (
            <Sun size={24} style={{ color: 'var(--text-secondary)' }} />
          )}
        </button>
      </div>
    </motion.div>
  )
}
