'use client'

import React, { useEffect, useMemo, useRef } from "react";
import HTMLFlipBook from "react-pageflip";
import type { UploadResult } from '@/types'

interface PhotoBookProps {
  images: UploadResult[]
  theme: 'light' | 'dark'
  onClose?: () => void
}

type PageContent =
  | { type: 'front-cover' }
  | { type: 'back-cover' }
  | { type: 'image'; url: string; index: number }
  | { type: 'blank' }

export default function PhotoBook({ images, theme, onClose }: PhotoBookProps) {
  const bookRef = useRef(null);
  const pageInputRef = useRef<HTMLInputElement>(null);

  const pageContents = useMemo<PageContent[]>(() => {
    const imageUrls = images.map(img => img.url);
    const needsPadding = imageUrls.length % 2 !== 0;
    const paddedImages = needsPadding ? [...imageUrls, ''] : imageUrls;

    const interiorPages: PageContent[] = paddedImages.map((url, index) =>
      url
        ? { type: 'image', url, index }
        : { type: 'blank' }
    );

    return [
      { type: 'front-cover' } as PageContent,
      ...interiorPages,
      { type: 'back-cover' } as PageContent,
    ];
  }, [images]);

  const totalPages = pageContents.length;

  const onFlip = (pageIndex: number) => {
    if (pageInputRef.current) {
      pageInputRef.current.value = String(pageIndex + 1);
    }
  };

  useEffect(() => {
    // keyboard navigation (left/right) and Enter to jump
    function onKey(e: KeyboardEvent) {
      const tag = (e.target && (e.target as any).tagName || "").toLowerCase();
      if (tag === "input") return;
      try {
        const pf = (bookRef.current as any)?.pageFlip?.();
        if (!pf) return;
        if (e.key === "ArrowLeft") pf.flipPrev();
        else if (e.key === "ArrowRight") pf.flipNext();
      } catch (err) {
        // ignore
      }
    }

    function onEnter(e: KeyboardEvent) {
      if (e.key !== "Enter") return;
      if (!pageInputRef.current) return;
      const val = parseInt((pageInputRef.current as any).value, 10);
      if (!isFinite(val)) return;
      const pageIndex = Math.max(0, Math.min(totalPages - 1, val - 1));
      const pf = (bookRef.current as any)?.pageFlip?.();
      if (pf) pf.flip(pageIndex);
    }

    window.addEventListener("keydown", onKey);
    window.addEventListener("keydown", onEnter);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keydown", onEnter);
    };
  }, [totalPages]);

  useEffect(() => {
    // pre-load the very first pages
    onFlip(0);
  }, []);

  useEffect(() => {
    // reset book position when image set changes
    const pf = (bookRef.current as any)?.pageFlip?.();
    if (pf) pf.flip(0);
    if (pageInputRef.current) pageInputRef.current.value = '1';
  }, [totalPages]);

  // control helpers
  const next = () => {
    const pf = (bookRef.current as any)?.pageFlip?.();
    if (pf) pf.flipNext();
  };
  const prev = () => {
    const pf = (bookRef.current as any)?.pageFlip?.();
    if (pf) pf.flipPrev();
  };
  const goTo = (pageNum: number) => {
    const pf = (bookRef.current as any)?.pageFlip?.();
    if (pf) pf.flip(pageNum);
  };

  return (
    <div style={{ 
      display: "flex", 
      flexDirection: "column", 
      alignItems: "center", 
      padding: 'clamp(16px, 4vw, 32px)',
      background: theme === 'dark' ? 'var(--bg-gradient-depth)' : 'var(--bg-gradient-depth)',
      minHeight: '100vh',
      position: 'relative',
      justifyContent: 'center'
    }}>
      <style>{`
        .book-wrap {
          width: min(90vw, 1100px);
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .page { 
          width: 100%; 
          height: 100%; 
          display:flex; 
          align-items:center; 
          justify-content:center; 
          box-sizing:border-box; 
          padding:24px; 
          background: var(--bg-surface, #ffffff); 
          border:1px solid rgba(0, 0, 0, 0.08); 
          box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04);
        }
        .cover { 
          background: linear-gradient(135deg, rgba(255, 107, 74, 0.9) 0%, rgba(255, 140, 102, 0.92) 45%, rgba(255, 107, 74, 0.8) 100%);
          color:#fff; 
          font-size: clamp(32px, 5vw, 46px); 
          font-family: var(--font-display, 'Outfit'), 'Inter', sans-serif;
          font-weight: 600;
          text-align: center;
          letter-spacing: 0.02em;
        }
        .page-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 18px;
          box-shadow: 0 16px 45px rgba(0, 0, 0, 0.25);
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
        .loader { font-size:20px; color:#888; }
        .close-button {
          position: absolute;
          top: 20px;
          right: 20px;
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
          color: #FF6B4A;
          font-size: 24px;
          font-weight: bold;
          transition: all 0.3s;
          z-index: 1000;
        }
        .close-button:hover {
          transform: scale(1.1);
          background: rgba(255, 107, 74, 0.1);
        }
      `}</style>

      {/* Close Button */}
      {onClose && (
        <button
          onClick={onClose}
          className="close-button"
          aria-label="Close book"
        >
          ×
        </button>
      )}

      <div className="book-wrap">
        <HTMLFlipBook
          width={520}
          height={680}
          minWidth={320}
          minHeight={420}
          maxWidth={700}
          maxHeight={900}
          ref={bookRef}
          onFlip={(e: any) => onFlip(e.data)}
          showCover={true}
          size="stretch"
          maxShadowOpacity={0.5}
          mobileScrollSupport={true}
        >
          {pageContents.map((content, index) => (
            <div
              key={`page-${index}`}
              className={`page ${index === 0 || index === pageContents.length - 1 ? 'cover' : ''}`}
            >
              {content.type === 'front-cover' && (
                <div>
                  <div>Memories</div>
                  <div style={{ fontSize: 'clamp(18px, 3vw, 24px)', marginTop: '12px', fontWeight: 400 }}>
                    Open to relive the moments
                  </div>
                </div>
              )}
              {content.type === 'back-cover' && (
                <div>
                  <div>Our Story</div>
                  <div style={{ fontSize: 'clamp(16px, 2.5vw, 22px)', marginTop: '12px', fontWeight: 400 }}>
                    Until the next chapter
                  </div>
                </div>
              )}
              {content.type === 'image' && (
                <img
                  src={content.url}
                  alt={`Page ${content.index + 1}`}
                  className="page-image"
                />
              )}
              {content.type === 'blank' && (
                <div className="blank-page">
                  <span>Reserved for your next memory</span>
                  <span style={{ fontSize: 'clamp(12px, 2vw, 16px)' }}>
                    Upload one more photo to fill this spread
                  </span>
                </div>
              )}
            </div>
          ))}
        </HTMLFlipBook>
      </div>

      <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
        <button onClick={prev}>Prev</button>
        <button onClick={next}>Next</button>

        <label style={{ marginLeft: 12 }} htmlFor="page-number">Page:</label>
        <input id="page-number" ref={pageInputRef} defaultValue="1" style={{ width: 60, marginLeft: 6 }} />
        <span style={{ marginLeft: 6 }}>of {totalPages}</span>
        <button style={{ marginLeft: 8 }} onClick={() => {
          const val = parseInt(pageInputRef.current?.value || '1', 10);
          if (!isFinite(val)) return;
          goTo(Math.max(0, Math.min(totalPages - 1, val - 1)));
        }}>Go</button>
      </div>

      <div style={{ marginTop: 10, color: '#666', fontSize: 13 }}>
        <em>Note:</em> This component uses <code>react-pageflip</code>. Install it via npm/yarn: <code>npm i react-pageflip</code> and import <code>HTMLFlipBook</code> as shown at the top of the file.
      </div>
    </div>
  );
}
