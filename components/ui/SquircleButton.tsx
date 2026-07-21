import React, { forwardRef } from 'react';
import { cn } from "@/lib/utils";
import { SquircleClip } from "./SquircleClip";

export interface SquircleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isLoading?: boolean;
}

export const SquircleButton = forwardRef<HTMLButtonElement, SquircleButtonProps>(({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className,
  ...props
}, ref) => {
  const radius = {
    sm: 8,
    md: 10,
    lg: 12,
    xl: 14
  }[size];

  const sizeStyles = {
    sm: 'text-xs font-semibold px-3 py-1.5 min-h-[32px]',
    md: 'text-xs font-bold px-4 py-2 min-h-[38px]',
    lg: 'text-sm font-extrabold px-6 py-3 min-h-[46px]',
    xl: 'text-base font-black px-8 py-4 min-h-[54px]'
  }[size];

  const variantStyles = {
    primary: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/95 disabled:bg-muted disabled:text-muted-foreground',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80 active:bg-secondary/90 disabled:bg-muted disabled:text-muted-foreground',
    outline: 'bg-transparent text-foreground hover:bg-muted active:bg-muted/80 disabled:text-muted-foreground',
    ghost: 'bg-transparent text-foreground hover:bg-muted/50 active:bg-muted disabled:text-muted-foreground',
    destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/95 disabled:bg-muted disabled:text-muted-foreground'
  }[variant];

  // We only add custom drop-shadow for primary and destructive button variant, avoiding clipping bugs
  const hasShadow = (variant === 'primary' || variant === 'destructive') && !disabled && !isLoading;
  const shadowClass = hasShadow ? "filter drop-shadow-[0_4px_8px_rgba(36,129,204,0.15)]" : "filter drop-shadow-none";

  return (
    /* LAYER 1: Shadow Wrapper Container */
    <div className={cn("inline-block w-full transition-transform duration-100 active:scale-[0.97]", shadowClass)}>
      
      {/* LAYER 2: Main interactive wrapper applying dynamic G2 curvature */}
      <SquircleClip
        cornerRadius={radius}
        cornerSmoothing={0.6}
        className="w-full h-full relative"
      >
        {/* LAYER 3: Interactive Button Layer */}
        <button
          ref={ref}
          disabled={disabled || isLoading}
          className={cn(
            "relative w-full flex items-center justify-center gap-2 overflow-hidden transition-colors cursor-pointer select-none text-center outline-none border-none",
            sizeStyles,
            variantStyles,
            className
          )}
          {...props}
        >
          {/* LAYER 4: Inner Overlay Border for outline variant */}
          {variant === 'outline' && (
            <div 
              className="absolute inset-0 pointer-events-none z-20 border border-border/60" 
              aria-hidden="true"
            />
          )}
          
          {/* Loading Spinner Content Layout */}
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 relative z-10">
              <svg 
                className="animate-spin h-3.5 w-3.5 text-current" 
                fill="none" 
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span>Processing...</span>
            </div>
          ) : (
            /* Default Static Content View */
            <span className="relative z-10 flex items-center justify-center gap-1.5 w-full h-full">
              {children}
            </span>
          )}
        </button>
      </SquircleClip>
    </div>
  );
});

SquircleButton.displayName = "SquircleButton";
