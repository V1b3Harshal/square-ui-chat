"use client";

import { useState, useEffect, useCallback } from "react";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { ChatMain } from "@/components/chat/chat-main";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { GridPattern } from "@/components/ui/grid-pattern";
import { MenuIcon, MessageSquare, Compass, Settings, ArrowLeft, XIcon, Users } from "lucide-react";
import { OnboardingModal } from "@/components/chat/onboarding-modal";
import { StoryViewer } from "@/components/chat/story-viewer";
import { LeftNavbar } from "@/components/chat/left-navbar";
import { DiscoverSidebar } from "@/components/chat/discover-sidebar";
import { ContactsSidebar } from "@/components/chat/contacts-sidebar";
import { ChatRightPanel } from "@/components/chat/chat-right-panel";
import { SquircleClip } from "@/components/ui/SquircleClip";

interface UserProfile {
  id: string;
  username: string;
  name: string;
  role: string;
  pfpUrl: string | null;
  bio: string | null;
  age?: number | null;
}

export function ChatAppClient() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [viewingProfileUser, setViewingProfileUser] = useState<UserProfile | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [activeRecipient, setActiveRecipient] = useState<any>(null);
  const [initialIsBlocked, setInitialIsBlocked] = useState(false);
  const [initialIsBlockedByRecipient, setInitialIsBlockedByRecipient] = useState(false);
  const [initialIsContact, setInitialIsContact] = useState(false);
  const [activeTab, setActiveTab] = useState<"chats" | "contacts" | "discover" | "settings">("chats");

  const [loading, setLoading] = useState(true);
  const [storyRecipient, setStoryRecipient] = useState<UserProfile | null>(null);

  // Handle replying to story: starts chat session and inserts DB message automatically
  const handleReplyToStory = useCallback(async (recipient: UserProfile, replyText: string, storyText: string) => {
    if (!sessionToken) return;
    try {
      // 1. Get or create conversation
      const convRes = await fetch("/api/chat/conversations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ recipientId: recipient.id }),
      });
      
      if (!convRes.ok) throw new Error("Failed to initialize conversation");
      const { conversationId } = await convRes.json();

      // 2. Send the reply message
      const msgRes = await fetch("/api/chat/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          conversationId,
          content: `⚡ *Replied to story:* "${storyText}"\n\n${replyText}`
        }),
      });

      if (!msgRes.ok) throw new Error("Failed to send reply message");

      // 3. Select the conversation to open the chat window
      setActiveConversationId(conversationId);
      setActiveRecipient(recipient);
    } catch (err) {
      console.error("Story reply handler error:", err);
    }
  }, [sessionToken]);

  const handleStartChat = useCallback(async (targetUser: any) => {
    if (!sessionToken) return;
    try {
      const res = await fetch("/api/chat/conversations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ recipientId: targetUser.id }),
      });
      if (res.ok) {
        const data = await res.json();
        setActiveConversationId(data.conversationId);
        setActiveRecipient(targetUser);
        setActiveTab("chats");
        setViewingProfileUser(null);
      }
    } catch (err) {
      console.error("Start chat error:", err);
    }
  }, [sessionToken]);

  // Load session from localStorage on startup
  useEffect(() => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("sessionToken");
      const cachedUser = localStorage.getItem("userProfile");
      if (token && cachedUser) {
        setSessionToken(token);
        try {
          setUser(JSON.parse(cachedUser));
        } catch {
          localStorage.removeItem("sessionToken");
          localStorage.removeItem("userProfile");
        }
      }
      setLoading(false);

      // Register PWA service worker
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("/sw.js")
          .then(() => console.log("Service Worker registered successfully"))
          .catch((err) => console.warn("Service Worker registration failed:", err));
      }
    }

    const handleUserUpdate = (e: Event) => {
      const updatedUser = (e as CustomEvent).detail;
      if (updatedUser) {
        setUser(updatedUser);
        localStorage.setItem("userProfile", JSON.stringify(updatedUser));
      }
    };
    window.addEventListener("hprime:user_updated", handleUserUpdate);
    return () => {
      window.removeEventListener("hprime:user_updated", handleUserUpdate);
    };
  }, []);

  // Handle session completion from onboarding modal
  const handleOnboardingComplete = (token: string, profile: UserProfile) => {
    localStorage.setItem("sessionToken", token);
    localStorage.setItem("userProfile", JSON.stringify(profile));
    setSessionToken(token);
    setUser(profile);
  };

  // Handle logout / session end
  const handleEndSession = useCallback(() => {
    localStorage.removeItem("sessionToken");
    localStorage.removeItem("userProfile");
    setSessionToken(null);
    setUser(null);
    setActiveConversationId(null);
    setActiveRecipient(null);
    window.location.reload();
  }, []);

  // Prevent keyboard viewport scrolling bugs on mobile devices
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;

    const handleResize = () => {
      const vv = window.visualViewport;
      if (!vv) return;
      document.documentElement.style.setProperty("--visual-height", `${vv.height}px`);
      window.scrollTo(0, 0);
    };

    window.visualViewport.addEventListener("resize", handleResize);
    window.visualViewport.addEventListener("scroll", handleResize);
    handleResize();

    const fallbackTimer = setInterval(() => {
      window.scrollTo(0, 0);
    }, 500);

    return () => {
      window.visualViewport?.removeEventListener("resize", handleResize);
      window.visualViewport?.removeEventListener("scroll", handleResize);
      clearInterval(fallbackTimer);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-muted-foreground text-sm font-mono animate-pulse">
        Decrypting secure storage...
      </div>
    );
  }

  // If no session exists, force onboarding
  if (!sessionToken || !user) {
    return <OnboardingModal onComplete={handleOnboardingComplete} />;
  }

  return (
    <div 
      className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-tr from-slate-100 via-zinc-200 to-indigo-100 dark:from-background dark:via-slate-900/60 dark:to-background"
      style={{ height: "var(--visual-height, 100vh)" }}
    >
      {/* Floating Desktop Frame Wrapper */}
      <div className="flex flex-1 overflow-hidden md:p-3 md:gap-3 bg-transparent max-w-[1520px] w-full mx-auto justify-center">
        
        {/* Column 1: Left Navigation Bar (Desktop) */}
        <SquircleClip 
          cornerRadius={24}
          cornerSmoothing={0.6}
          className="hidden md:block w-[76px] xl:w-[240px] shrink-0 h-full relative"
        >
          <div className="absolute inset-0 bg-background/65 dark:bg-background/60 backdrop-blur-md overflow-hidden">
            <LeftNavbar
              currentUser={user}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              onLogout={handleEndSession}
              totalUnreadCount={0}
            />
          </div>
          <div className="absolute inset-0 pointer-events-none z-20 border border-border/20" />
        </SquircleClip>

        {/* Column 2: Middle Sidebar (Chats, Discover, Settings) */}
        <SquircleClip 
          cornerRadius={24}
          cornerSmoothing={0.6}
          className="hidden md:block w-80 shrink-0 h-full relative"
        >
          <div className="absolute inset-0 bg-background/65 dark:bg-background/60 backdrop-blur-md overflow-hidden">
            {activeTab === "chats" && (
              <ChatSidebar 
                sessionToken={sessionToken}
                currentUser={user}
                activeConversationId={activeConversationId}
                onSelectConversation={(id, recipient, isBlocked, isBlockedByRecipient, isContact) => {
                  setActiveConversationId(id);
                  setActiveRecipient(recipient);
                  setInitialIsBlocked(isBlocked || false);
                  setInitialIsBlockedByRecipient(isBlockedByRecipient || false);
                  setInitialIsContact(isContact || false);
                }}
                onLogout={handleEndSession}
                onOpenStory={setStoryRecipient}
              />
            )}

            {activeTab === "contacts" && (
              <ContactsSidebar
                sessionToken={sessionToken}
                onSelectProfile={setViewingProfileUser}
                onStartChat={handleStartChat}
              />
            )}

            {activeTab === "discover" && (
              <DiscoverSidebar
                sessionToken={sessionToken}
                onSelectProfile={setViewingProfileUser}
                onStartChat={handleStartChat}
              />
            )}

            {activeTab === "settings" && (
              <ChatRightPanel
                currentUser={user}
                recipient={null}
                messages={[]}
                onLogout={handleEndSession}
              />
            )}
          </div>
          <div className="absolute inset-0 pointer-events-none z-20 border border-border/20" />
        </SquircleClip>

        {/* Columns 3 & 4: Main Chat Area / Mobile Tab Navigation */}
        <div className="flex-grow flex-1 min-w-0 flex flex-col overflow-hidden relative h-full">
          
          {/* Mobile Unified Header (Visible only when no conversation is active) */}
          {!activeConversationId && (
            <div className="flex md:hidden items-center justify-between border-b border-border/40 px-4 h-14 bg-background/85 dark:bg-background/85 backdrop-blur-md z-30 shrink-0">
              <span className="text-sm font-extrabold tracking-wider font-mono uppercase text-foreground">
                {activeTab === "chats" && "Chats"}
                {activeTab === "discover" && "Discover"}
                {activeTab === "contacts" && "Contacts"}
                {activeTab === "settings" && "Settings"}
              </span>
              <div className="flex items-center gap-2">
                <Avatar className="size-7 border border-border">
                  {user.pfpUrl ? (
                    <AvatarImage src={user.pfpUrl} alt={user.name} />
                  ) : null}
                  <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                    {user.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <ThemeToggle />
              </div>
            </div>
          )}

          <div className="flex-1 overflow-hidden relative flex flex-col h-full">
            {/* Mobile-specific view rendering */}
            <div className="flex-1 h-full md:hidden">
              {!activeConversationId ? (
                <div className="h-full overflow-hidden">
                  {activeTab === "chats" && (
                    <ChatSidebar 
                      sessionToken={sessionToken}
                      currentUser={user}
                      activeConversationId={activeConversationId}
                      onSelectConversation={(id, recipient, isBlocked, isBlockedByRecipient, isContact) => {
                        setActiveConversationId(id);
                        setActiveRecipient(recipient);
                        setInitialIsBlocked(isBlocked || false);
                        setInitialIsBlockedByRecipient(isBlockedByRecipient || false);
                        setInitialIsContact(isContact || false);
                      }}
                      onLogout={handleEndSession}
                      onOpenStory={setStoryRecipient}
                    />
                  )}

                  {activeTab === "contacts" && (
                    <ContactsSidebar
                      sessionToken={sessionToken}
                      onSelectProfile={setViewingProfileUser}
                      onStartChat={handleStartChat}
                    />
                  )}

                  {activeTab === "discover" && (
                    <DiscoverSidebar
                      sessionToken={sessionToken}
                      onSelectProfile={setViewingProfileUser}
                      onStartChat={handleStartChat}
                    />
                  )}

                  {activeTab === "settings" && (
                    <ChatRightPanel
                      currentUser={user}
                      recipient={null}
                      messages={[]}
                      onLogout={handleEndSession}
                    />
                  )}
                </div>
              ) : (
                <ChatMain 
                  sessionToken={sessionToken}
                  currentUser={user}
                  conversationId={activeConversationId}
                  recipient={activeRecipient}
                  onLogout={handleEndSession}
                  onMenuClick={() => {}}
                  onViewProfile={setViewingProfileUser}
                  onCloseChat={() => {
                    setActiveConversationId(null);
                    setActiveRecipient(null);
                  }}
                  shadowUserId={undefined}
                  initialIsBlocked={initialIsBlocked}
                  initialIsBlockedByRecipient={initialIsBlockedByRecipient}
                  initialIsContact={initialIsContact}
                  onStartChat={handleStartChat}
                />
              )}
            </div>

            {/* Desktop-specific view rendering */}
            <div className="hidden md:flex flex-col flex-1 h-full">
              <ChatMain 
                sessionToken={sessionToken}
                currentUser={user}
                conversationId={activeConversationId}
                recipient={activeConversationId ? activeRecipient : viewingProfileUser}
                onLogout={handleEndSession}
                onMenuClick={() => {}}
                onViewProfile={setViewingProfileUser}
                onCloseChat={() => {
                  if (activeConversationId) {
                    setActiveConversationId(null);
                    setActiveRecipient(null);
                  } else {
                    setViewingProfileUser(null);
                  }
                }}
                shadowUserId={undefined}
                initialIsBlocked={activeConversationId ? initialIsBlocked : undefined}
                initialIsBlockedByRecipient={activeConversationId ? initialIsBlockedByRecipient : undefined}
                initialIsContact={activeConversationId ? initialIsContact : undefined}
                onStartChat={handleStartChat}
              />
            </div>
          </div>

          {/* Mobile Bottom Navigation Bar (Visible only when no conversation is active) */}
          {!activeConversationId && (
            <div className="flex md:hidden items-center justify-around border-t border-border/40 bg-background/85 dark:bg-background/85 backdrop-blur-md h-16 shrink-0 z-30">
              <button
                onClick={() => setActiveTab("chats")}
                className={cn(
                  "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all",
                  activeTab === "chats" ? "text-primary" : "text-muted-foreground"
                )}
              >
                <MessageSquare className="size-5" />
                <span className="text-[10px] font-semibold">Chats</span>
              </button>
              <button
                onClick={() => setActiveTab("contacts")}
                className={cn(
                  "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all",
                  activeTab === "contacts" ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Users className="size-5" />
                <span className="text-[10px] font-semibold">Contacts</span>
              </button>
              <button
                onClick={() => setActiveTab("discover")}
                className={cn(
                  "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all",
                  activeTab === "discover" ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Compass className="size-5" />
                <span className="text-[10px] font-semibold">Discover</span>
              </button>
              <button
                onClick={() => setActiveTab("settings")}
                className={cn(
                  "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all",
                  activeTab === "settings" ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Settings className="size-5" />
                <span className="text-[10px] font-semibold">Settings</span>
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Standalone sliding Right Side Drawer for Contact Info (Visible only on mobile) */}
      {viewingProfileUser && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 dark:bg-black/60 md:hidden backdrop-blur-xs animate-in fade-in duration-200">
          <div className="absolute inset-0 pointer-events-auto" onClick={() => setViewingProfileUser(null)} />
          <div className="relative w-full h-full flex flex-col overflow-hidden bg-background dark:bg-background pointer-events-auto">
            <ChatRightPanel
              currentUser={user}
              recipient={viewingProfileUser}
              messages={[]}
              onLogout={() => {}}
              onStartChat={handleStartChat}
              sessionToken={sessionToken}
              onClose={() => setViewingProfileUser(null)}
            />
          </div>
        </div>
      )}

      {/* Fullscreen Instagram-style Story Viewer Modal */}
      {storyRecipient && (
        <StoryViewer
          recipient={storyRecipient}
          isOpen={!!storyRecipient}
          onClose={() => setStoryRecipient(null)}
          onSendReply={async (replyText, storyText) => {
            await handleReplyToStory(storyRecipient, replyText, storyText);
          }}
        />
      )}
    </div>
  );
}
