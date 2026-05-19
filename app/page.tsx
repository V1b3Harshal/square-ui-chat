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

  const handleOnboardingComplete = (name: string) => {
    setUserName(name);
    setShowOnboarding(false);
  };

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-background">
      {showOnboarding && <OnboardingModal onComplete={handleOnboardingComplete} />}
      
      <div className="flex flex-1 overflow-hidden">
        <div className="hidden md:block w-64 border-r border-border z-10 bg-sidebar">
          <ChatSidebar userName={userName} />
        </div>

        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent
            side="left"
            className="w-64 p-0 border-none [&>button]:hidden z-50"
          >
            <ChatSidebar userName={userName} />
          </SheetContent>
        </Sheet>

        <div className="flex flex-1 flex-col overflow-hidden relative">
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
                <Button variant="ghost" size="icon-sm">
                  <Github className="size-4" />
                </Button>
                <ThemeToggle />
              </div>
            </div>
          )}

          <div className="flex-1 overflow-hidden relative">
            <GridPattern className="pointer-events-none" />

            <div className="relative z-10 h-full">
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
