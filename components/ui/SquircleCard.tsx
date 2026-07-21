import React, { forwardRef } from 'react';
import { cn } from "@/lib/utils";
import { SquircleClip } from "./SquircleClip";

export interface SquircleCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showBorder?: boolean;
  shadow?: string;
  borderColor?: string;
}

export const SquircleCard = forwardRef<HTMLDivElement, SquircleCardProps>(({
  children,
  size = 'md',
  showBorder = true,
  shadow = "drop-shadow-[0_4px_12px_rgba(0,0,0,0.05)]",
  borderColor = "border-border/40",
  className = "",
  ...props
}, ref) => {
  const radius = {
    sm: 12,
    md: 18,
    lg: 24,
    xl: 32
  }[size];

  return (
    /* LAYER 1: Shadow Wrapper Container using CSS filters */
    <div ref={ref} className={cn("filter transition-all", shadow)}>
      
      {/* LAYER 2: Main body applying G2 continuous corner via SquircleClip */}
      <SquircleClip 
        cornerRadius={radius}
        cornerSmoothing={0.6}
        className={cn("relative overflow-hidden bg-card text-card-foreground", className)} 
        {...props}
      >
        {/* LAYER 3: Inner Overlay Border */}
        {showBorder && (
          <div 
            className={cn("absolute inset-0 pointer-events-none z-20 border", borderColor)} 
            aria-hidden="true"
          />
        )}
        
        {/* Content viewport */}
        <div className="relative z-10 w-full h-full">
          {children}
        </div>
      </SquircleClip>
    </div>
  );
});

SquircleCard.displayName = "SquircleCard";
