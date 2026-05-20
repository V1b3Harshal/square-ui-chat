"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Logo } from "@/components/ui/logo";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "error-callback"?: () => void;
          theme?: "light" | "dark" | "auto";
        }
      ) => string;
    };
  }
}

interface OnboardingModalProps {
  onComplete: (name: string, source: string, purpose: string) => Promise<void> | void;
}

export function OnboardingModal({ onComplete }: OnboardingModalProps) {
  const [name, setName] = useState("");
  const [source, setSource] = useState("");
  const [purpose, setPurpose] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const turnstileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scriptId = "cf-turnstile-script";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    
    const renderWidget = () => {
      if (window.turnstile && turnstileRef.current) {
        try {
          window.turnstile.render(turnstileRef.current, {
            sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA",
            callback: (token: string) => {
              setTurnstileToken(token);
            },
            "error-callback": () => {
              console.error("Turnstile verification failed");
            },
            theme: "dark"
          });
        } catch (e) {
          console.error("Failed to render Turnstile", e);
        }
      }
    };

    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onloadTurnstileCallback";
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
      
      (window as any).onloadTurnstileCallback = () => {
        renderWidget();
      };
    } else {
      if ((window as any).turnstile) {
        renderWidget();
      } else {
        const checkInterval = setInterval(() => {
          if ((window as any).turnstile) {
            clearInterval(checkInterval);
            renderWidget();
          }
        }, 100);
      }
    }

    return () => {
      delete (window as any).onloadTurnstileCallback;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && turnstileToken) {
      setIsSubmitting(true);
      try {
        await onComplete(name.trim(), source, purpose);
      } catch (err) {
        console.error("Connection failed:", err);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 h-32 w-32 rounded-full bg-purple-500/20 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 h-32 w-32 rounded-full bg-blue-500/20 blur-3xl"></div>
        
        <div className="relative z-10 flex flex-col items-center mb-6">
          <Logo className="size-12 mb-4 text-primary" />
          <h2 className="text-2xl font-bold tracking-tight">Welcome to Hprime AI</h2>
          <p className="text-sm text-muted-foreground mt-1 text-center">
            Set up your profile to start exploring.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="relative z-10 space-y-4">
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Your Name <span className="text-destructive">*</span>
            </label>
            <Input
              id="name"
              placeholder="e.g. John Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="bg-background"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              How did you hear about us? <span className="text-muted-foreground text-xs font-normal">(Optional)</span>
            </label>
            <Select value={source} onValueChange={setSource}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Select an option" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="social">Social Media</SelectItem>
                <SelectItem value="friend">Friend / Referral</SelectItem>
                <SelectItem value="search">Search Engine</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              What will you use Hprime AI for? <span className="text-muted-foreground text-xs font-normal">(Optional)</span>
            </label>
            <Select value={purpose} onValueChange={setPurpose}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Select an option" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="work">Work</SelectItem>
                <SelectItem value="study">Study</SelectItem>
                <SelectItem value="creative">Creative Projects</SelectItem>
                <SelectItem value="exploring">Just Exploring</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Cloudflare Turnstile */}
          <div className="flex justify-center py-2 shrink-0 select-none">
            <div ref={turnstileRef} className="min-h-[65px] flex items-center justify-center"></div>
          </div>

          <div className="pt-2">
            <Button 
              type="submit" 
              className="w-full h-11 relative"
              disabled={!name.trim() || !turnstileToken || isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Connecting to Secure Channel...
                </span>
              ) : (
                "Get Started"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
