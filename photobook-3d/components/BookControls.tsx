'use client'

import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface BookControlsProps {
  onPrev: () => void
  onNext: () => void
  onGoTo: (pageNum: number) => void
  pageInputRef: React.RefObject<HTMLInputElement>
  numPages: number
  theme: 'light' | 'dark'
}

export default function BookControls({ 
  onPrev, 
  onNext, 
  onGoTo, 
  pageInputRef, 
  numPages, 
  theme 
}: BookControlsProps) {
  
  const handleGoToPage = () => {
    if (!pageInputRef.current) return;
    const val = parseInt(pageInputRef.current.value, 10);
    if (!isFinite(val)) return;
    const pageIndex = Math.max(0, Math.min(numPages - 1, val - 1));
    onGoTo(pageIndex);
  };

  return (
    <div className="controls-container">
      <button 
        onClick={onPrev}
        className="control-button"
        aria-label="Previous page"
      >
        <ChevronLeft size={20} />
        <span style={{ marginLeft: '4px' }}>Prev</span>
      </button>
      
      <button 
        onClick={onNext}
        className="control-button"
        aria-label="Next page"
      >
        <span style={{ marginRight: '4px' }}>Next</span>
        <ChevronRight size={20} />
      </button>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <label 
          htmlFor="page-number" 
          className="page-info"
        >
          Page:
        </label>
        <input 
          id="page-number" 
          ref={pageInputRef} 
          defaultValue="1" 
          className="page-input"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleGoToPage();
            }
          }}
        />
        <span className="page-info">of {numPages}</span>
        <button 
          onClick={handleGoToPage}
          className="control-button"
          style={{ 
            padding: '8px 16px',
            fontSize: '14px'
          }}
        >
          Go
        </button>
      </div>
    </div>
  );
}