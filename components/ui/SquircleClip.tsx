'use client';

import React, { useState, useEffect, useRef, useId } from 'react';
import { getSvgPath } from 'figma-squircle';

interface SquircleClipProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  cornerRadius?: number;
  cornerSmoothing?: number;
  className?: string;
  style?: React.CSSProperties;
  responsive?: boolean;
}

export function SquircleClip({
  children,
  cornerRadius = 24,
  cornerSmoothing = 0.6,
  className = '',
  style = {},
  responsive = false,
  ...props
}: SquircleClipProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState<string>('');
  const clipId = 'clip-' + useId().replace(/:/g, '-');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updatePath = () => {
      const rect = el.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w > 0 && h > 0) {
        if (responsive && typeof window !== 'undefined' && window.innerWidth < 768) {
          setPath('');
          return;
        }
        const p = getSvgPath({
          width: w,
          height: h,
          cornerRadius,
          cornerSmoothing
        });
        setPath(p);
      }
    };

    updatePath();

    const observer = new ResizeObserver(() => {
      updatePath();
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [cornerRadius, cornerSmoothing]);

  return (
    <div 
      ref={containerRef} 
      className={className} 
      style={{ 
        ...style,
        clipPath: path ? `url(#${clipId})` : undefined 
      }}
      {...props}
    >
      {path && (
        <svg className="absolute pointer-events-none opacity-0 h-0 w-0" aria-hidden="true">
          <defs>
            <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
              <path d={path} />
            </clipPath>
          </defs>
        </svg>
      )}
      {children}
    </div>
  );
}
