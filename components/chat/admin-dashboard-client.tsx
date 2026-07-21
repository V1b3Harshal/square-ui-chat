"use client";

import { useState, useEffect, useCallback } from "react";
import { OnboardingModal } from "@/components/chat/onboarding-modal";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { ChatMain } from "@/components/chat/chat-main";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { LogOutIcon, EyeIcon, UserCheck, ShieldAlert, Users, Calendar, ArrowRight, ArrowLeft, Loader2 } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { GridPattern } from "@/components/ui/grid-pattern";
import { Logo } from "@/components/ui/logo";

interface UserProfile {
  id: string;
  username: string;
  name: string;
  role: string;
  pfpUrl: string | null;
  bio: string | null;
}

export function AdminDashboardClient() {
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [loading, setLoading] = useState(true);

  // Ghost Clone Shadow States
  const [shadowedUser, setShadowedUser] = useState<UserProfile | null>(null);
  const [shadowConversationId, setShadowConversationId] = useState<string | null>(null);
  const [shadowRecipient, setShadowRecipient] = useState<UserProfile | null>(null);

  // Load session from localStorage on startup
  useEffect(() => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("sessionToken");
      const cachedUser = localStorage.getItem("userProfile");
      if (token && cachedUser) {
        try {
          const userObj = JSON.parse(cachedUser);
          if (userObj.role === "admin") {
            setSessionToken(token);
            setCurrentUser(userObj);
          } else {
            // Not an admin, clear credentials
            localStorage.removeItem("sessionToken");
            localStorage.removeItem("userProfile");
          }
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
  }, []);

  // Fetch all registered users in the database
  const fetchUsers = useCallback(async () => {
    if (!sessionToken) return;
    setIsLoadingUsers(true);
    try {
      const res = await fetch("/api/admin/users", {
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      console.error("Failed to load users:", err);
    } finally {
      setIsLoadingUsers(false);
    }
  }, [sessionToken]);

  useEffect(() => {
    if (sessionToken && currentUser?.role === "admin" && !shadowedUser) {
      fetchUsers();
    }
  }, [sessionToken, currentUser, shadowedUser, fetchUsers]);

  // Handle successful admin login from onboarding modal
  const handleOnboardingComplete = (token: string, profile: UserProfile) => {
    localStorage.setItem("sessionToken", token);
    localStorage.setItem("userProfile", JSON.stringify(profile));
    setSessionToken(token);
    setCurrentUser(profile);
  };

  // Handle admin logout
  const handleLogout = () => {
    localStorage.removeItem("sessionToken");
    localStorage.removeItem("userProfile");
    setSessionToken(null);
    setCurrentUser(null);
    setShadowedUser(null);
    setShadowConversationId(null);
    setShadowRecipient(null);
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-muted-foreground text-sm font-mono animate-pulse">
        Decrypting Admin Console...
      </div>
    );
  }

  // Enforce admin login
  if (!sessionToken || !currentUser || currentUser.role !== "admin") {
    return <OnboardingModal onComplete={handleOnboardingComplete} defaultMode="admin-login" />;
  }

  // ── RENDER SHADOW SESSION WORKSPACE ──
  if (shadowedUser) {
    return (
      <div className="fixed inset-0 flex flex-col overflow-hidden bg-background">
        {/* Shadow Banner */}
        <div className="h-10 bg-amber-500/10 border-b border-amber-500/20 px-4 flex items-center justify-between z-30 select-none">
          <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 font-semibold">
            <ShieldAlert className="size-4 animate-pulse" />
            <span>Ghost Clone Active: Shadowing @{shadowedUser.username}</span>
          </div>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => {
              setShadowedUser(null);
              setShadowConversationId(null);
              setShadowRecipient(null);
            }}
            className="h-7 text-[10px] uppercase font-bold text-amber-600 hover:text-amber-500 hover:bg-amber-500/15"
          >
            <ArrowLeft className="size-3 mr-1" /> Exit Shadow
          </Button>
        </div>

        {/* Shadow Chat Layout */}
        <div className="flex flex-1 overflow-hidden p-3 gap-3 bg-transparent">
          {/* Shadowed User's Chat List Sidebar Card */}
          <div className="w-72 shrink-0 h-full rounded-[24px] border border-border/20 bg-card dark:bg-zinc-950 overflow-hidden">
            <ChatSidebar 
              sessionToken={sessionToken}
              currentUser={shadowedUser}
              activeConversationId={shadowConversationId}
              onSelectConversation={(id, recipient) => {
                setShadowConversationId(id);
                setShadowRecipient(recipient);
              }}
              onLogout={() => {}}
              shadowUserId={shadowedUser.id}
            />
          </div>

          {/* Shadowed User's Chat Pane Area */}
          <div className="flex-grow flex-1 flex flex-col overflow-hidden relative h-full">
            <div className="flex-1 overflow-hidden relative flex flex-col h-full">
              <ChatMain 
                sessionToken={sessionToken}
                currentUser={shadowedUser}
                conversationId={shadowConversationId}
                recipient={shadowRecipient}
                onLogout={() => {}}
                shadowUserId={shadowedUser.id}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── RENDER CORE ADMIN USERS LIST ──
  return (
    <div className="fixed inset-0 flex flex-col bg-background overflow-hidden p-4 md:p-6 select-none">
      
      {/* Top Admin Header */}
      <div className="flex justify-between items-center pb-4 border-b border-border z-20 shrink-0">
        <div className="flex items-center gap-3">
          <Logo className="size-8 text-primary" />
          <div>
            <h1 className="text-md font-extrabold tracking-tight">Hprime Chat Control</h1>
            <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-widest leading-none">Global Administrator</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button 
            variant="ghost" 
            size="icon-sm" 
            onClick={handleLogout}
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            title="Sign Out Admin"
          >
            <LogOutIcon className="size-4" />
          </Button>
        </div>
      </div>

      <GridPattern className="pointer-events-none opacity-40" />

      {/* Main Panel Content */}
      <div className="flex-1 flex overflow-hidden mt-6 relative z-10 gap-6">
        
        {/* Left pane: User Index */}
        <div className="w-full max-w-sm rounded-xl border border-border bg-card/60 backdrop-blur-md p-4 flex flex-col h-full overflow-hidden">
          <div className="flex items-center gap-2 mb-4 shrink-0">
            <Users className="size-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Registered Users</h2>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar space-y-2">
            {isLoadingUsers ? (
              <div className="flex flex-col items-center justify-center py-20 gap-2.5">
                <Loader2 className="size-6 text-primary animate-spin" />
                <span className="text-[10px] text-muted-foreground font-mono">Decrypting user index...</span>
              </div>
            ) : users.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-20">No users registered yet.</p>
            ) : (
              users.map((userObj) => (
                <div 
                  key={userObj.id} 
                  className="flex items-center justify-between p-3 rounded-lg border border-border bg-background/50 hover:bg-background/80 transition-all group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar className="size-9 border border-border shrink-0">
                      {userObj.pfpUrl ? (
                        <AvatarImage src={userObj.pfpUrl} alt={userObj.name} />
                      ) : (
                        <AvatarFallback className="bg-primary/5 text-primary text-xs uppercase font-bold">
                          {userObj.name.slice(0, 2)}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div className="flex flex-col min-w-0 text-left">
                      <span className="font-semibold text-xs text-foreground truncate">{userObj.name}</span>
                      <span className="text-[10px] text-muted-foreground truncate">@{userObj.username}</span>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    onClick={() => setShadowedUser(userObj)}
                    className="h-8 text-[10px] font-bold uppercase tracking-wide bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-white transition-all shrink-0"
                  >
                    <EyeIcon className="size-3.5 mr-1" /> Shadow
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right pane: Stats Overview / Guide */}
        <div className="hidden md:flex flex-1 flex-col rounded-xl border border-border bg-card/60 backdrop-blur-md p-6 h-full justify-between items-center text-center">
          <div className="flex flex-col items-center justify-center flex-1 max-w-md gap-4">
            <UserCheck className="size-12 text-primary/80 animate-pulse" />
            <h3 className="text-lg font-bold">Welcome to Admin Control</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              This terminal provides secure overview of the entire chat server. You can view all registered users and activate **Ghost Clone sessions**.
            </p>
            <div className="p-4 bg-muted/30 border border-border rounded-xl text-left text-xs leading-relaxed space-y-2.5">
              <p className="font-semibold text-foreground flex items-center gap-1.5">
                💡 <span className="uppercase text-[10px] tracking-wider font-bold">Ghost Clone Rules:</span>
              </p>
              <p>1. Activates a silent second device session for the shadowed user.</p>
              <p>2. The user will **not** get disconnected, nor will they receive any security alerts.</p>
              <p>3. You can browse their contacts, read conversation histories, and send messages on their behalf.</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5 text-[9px] font-bold text-muted-foreground uppercase tracking-widest shrink-0 mt-4 border-t border-border/60 w-full pt-4 justify-center">
            <Calendar className="size-3.5" /> Established 2026 • Secure Admin Node
          </div>
        </div>

      </div>
    </div>
  );
}
