"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CheckIcon, SparklesIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface CouponBannerProps {
  onActivated: (sessionId: string) => void;
  isActive: boolean;
}

export function CouponBanner({ onActivated, isActive }: CouponBannerProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleApply = async () => {
    if (code.trim().length === 0) {
      setError("Invalid promo code");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.toUpperCase() }),
      });

      if (response.ok) {
        const data = await response.json();
        onActivated(data.sessionId);
      } else if (response.status === 429) {
        setError("Too many attempts. Please try again later.");
      } else {
        setError("Invalid promo code. Try again.");
      }
    } catch (err) {
      setError("Connection error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  if (isActive) {
    return (
      <div className="w-full py-2 px-4 bg-emerald-500/10 border-b border-emerald-500/20 flex items-center justify-center gap-2 animate-ghost-appear">
        <CheckIcon className="size-4 text-emerald-500" />
        <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
          ✓ Priority routing enabled for this session.
        </span>
      </div>
    );
  }

  return (
    <div className="w-full bg-linear-to-r from-purple-600/10 via-blue-600/10 to-pink-600/10 border-b border-border py-2 px-4 flex flex-col sm:flex-row items-center justify-center gap-3 transition-all duration-300">
      <div className="flex items-center gap-2">
        <SparklesIcon className="size-4 text-purple-500 animate-pulse" />
        <p className="text-sm font-medium">
          🎉 Enter promo code for 10% off Premium!
        </p>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative group">
          <Input
            placeholder="PROMOCODE"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={20}
            className={cn(
              "h-8 w-32 bg-background/50 border-border focus-visible:ring-purple-500 uppercase text-center text-xs tracking-widest font-mono",
              error && "border-destructive focus-visible:ring-destructive"
            )}
            onKeyDown={(e) => e.key === "Enter" && handleApply()}
          />
          {error && (
            <div className="absolute top-full left-0 mt-1 text-[10px] text-destructive font-medium whitespace-nowrap">
              {error}
            </div>
          )}
        </div>
        <Button 
          size="sm" 
          className="h-8 px-4 bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
          onClick={handleApply}
          disabled={loading || code.trim().length === 0}
        >
          {loading ? "..." : "Apply"}
        </Button>
      </div>
    </div>
  );
}
