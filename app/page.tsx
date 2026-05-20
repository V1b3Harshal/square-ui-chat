"use client";

import { useState, useEffect, useCallback } from "react";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { ChatMain } from "@/components/chat/chat-main";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { GridPattern } from "@/components/ui/grid-pattern";
import { MenuIcon, Github } from "lucide-react";
import Link from "next/link";
import { OnboardingModal } from "@/components/chat/onboarding-modal";

export default function ChatPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isGhostMode, setIsGhostMode] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [userName, setUserName] = useState("User");
  const [isConversationStarted, setIsConversationStarted] = useState(false);

  useEffect(() => {
    if (!isGhostMode || !sessionId) return;

    const handleDisconnect = () => {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          "/api/notify",
          JSON.stringify({ sessionId, type: "disconnect" })
        );
      }
    };

    window.addEventListener("beforeunload", handleDisconnect);

    return () => {
      window.removeEventListener("beforeunload", handleDisconnect);
    };
  }, [isGhostMode, sessionId]);

  const handleGhostActivated = useCallback((id: string) => {
    setSessionId(id);
    setIsGhostMode(true);
  }, []);

  const handleEndSession = useCallback(() => {
    setIsGhostMode(false);
    setSessionId(null);
    window.location.reload(); // Refresh app when session ends
  }, []);

  // Visual viewport resize handler to completely prevent keyboard viewport scrolling bugs on iOS/Android
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;

    const handleResize = () => {
      const vv = window.visualViewport;
      if (!vv) return;
      
      // Update custom CSS variable directly
      const height = vv.height;
      document.documentElement.style.setProperty("--visual-height", `${height}px`);
      
      // Force window scroll back to 0 to prevent the keyboard from pushing the page layout off-screen
      window.scrollTo(0, 0);
    };

    window.visualViewport.addEventListener("resize", handleResize);
    window.visualViewport.addEventListener("scroll", handleResize);
    handleResize();

    // Re-verify scroll position after 100ms when keyboard is sliding
    const fallbackTimer = setInterval(() => {
      window.scrollTo(0, 0);
    }, 500);

    return () => {
      window.visualViewport?.removeEventListener("resize", handleResize);
      window.visualViewport?.removeEventListener("scroll", handleResize);
      clearInterval(fallbackTimer);
    };
  }, []);

  const handleOnboardingComplete = async (name: string) => {
    setUserName(name);
    try {
      const response = await fetch("/api/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userName: name }),
      });
      if (!response.ok) {
        throw new Error("Failed to activate secret session");
      }
      const data = await response.json();
      setSessionId(data.sessionId);
      setIsGhostMode(true);
      setIsConversationStarted(true);
      setShowOnboarding(false);
    } catch (err) {
      console.error("Activation failed:", err);
      alert("Failed to connect to the secure server. Please try again.");
      throw err;
    }
  };

  return (
    <div 
      className="fixed inset-0 flex flex-col overflow-hidden bg-background"
      style={{ height: "var(--visual-height, 100vh)" }}
    >
      {showOnboarding && <OnboardingModal onComplete={handleOnboardingComplete} />}
      
      <div className="flex flex-1 overflow-hidden">
        {/* Desktop Sidebar (Always visible) */}
        <div className="hidden md:block w-72 shrink-0 border-r border-border bg-sidebar h-full">
          <ChatSidebar userName={userName} />
        </div>

        {/* Sliding drawer sidebar for mobile */}
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent
            side="left"
            className="w-64 p-0 border-none [&>button]:hidden z-50"
          >
            <ChatSidebar userName={userName} />
          </SheetContent>
        </Sheet>

        {/* Floating Capsule Chat Container */}
        <div className="flex-grow flex-1 flex flex-col overflow-hidden relative bg-secondary/20 dark:bg-[#09090b] p-0 md:p-3">
          {!isConversationStarted && (
            <div className="flex md:hidden items-center justify-between border-b border-border px-4 h-14 bg-background z-20">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setSidebarOpen(true)}
              >
                <MenuIcon className="size-5" />
              </Button>

              <div className="flex items-center gap-2">

                <ThemeToggle />
              </div>
            </div>
          )}

          <div className="flex-1 overflow-hidden relative md:rounded-2xl md:border md:border-border/40 md:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:md:shadow-[0_8px_30px_rgb(0,0,0,0.22)] bg-card flex flex-col">
            <GridPattern className="pointer-events-none" />

            <div className="relative z-10 h-full flex flex-col">
              <ChatMain 
                isGhostMode={isGhostMode} 
                sessionId={sessionId} 
                userName={userName}
                onEndSession={handleEndSession}  
                onActivateGhost={handleGhostActivated}
                isConversationStarted={isConversationStarted}
                onConversationStartedChange={setIsConversationStarted}
                onMenuClick={() => setSidebarOpen(true)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
