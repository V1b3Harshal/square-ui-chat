"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  SearchIcon, 
  Plus, 
  Loader2,
  Pin,
  Compass,
  VolumeX
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

interface UserProfile {
  id: string;
  username: string;
  name: string;
  role: string;
  pfpUrl: string | null;
  bio: string | null;
}

interface Conversation {
  id: string;
  createdAt: string;
  recipient: UserProfile;
  lastMessage: {
    content: string;
    type: string;
    created_at: string;
    sender_id: string;
    is_read: boolean;
  } | null;
  lastReceivedMessage: {
    content: string;
    type: string;
    created_at: string;
    sender_id: string;
    is_read: boolean;
  } | null;
  unreadCount: number;
  isBlocked?: boolean;
  isBlockedByRecipient?: boolean;
  isContact?: boolean;
}

interface ChatSidebarProps {
  sessionToken: string;
  currentUser: UserProfile;
  activeConversationId: string | null;
  onSelectConversation: (
    id: string,
    recipient: UserProfile,
    isBlocked?: boolean,
    isBlockedByRecipient?: boolean,
    isContact?: boolean
  ) => void;
  onLogout: () => void;
  shadowUserId?: string; // Optional: for Admin Shadowing
  onOpenStory?: (recipient: UserProfile) => void;
}

// Generate premium fallback gradient based on user's name
const getAvatarGradient = (name: string) => {
  const charCode = name.charCodeAt(0) || 0;
  const gradients = [
    "from-orange-400 to-amber-500",   // Warm Orange/Amber (like in user screenshot)
    "from-pink-500 to-rose-500",      // Energetic Rose
    "from-purple-500 to-indigo-600",  // Deep Indigo
    "from-blue-400 to-sky-500",       // Sky Blue
    "from-emerald-400 to-teal-500"     // Emerald/Teal
  ];
  return gradients[charCode % gradients.length];
};

// Telegram/iOS-style date and time formatter
const formatDateTime = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  const targetDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  
  if (targetDate.getTime() === today.getTime()) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } else if (targetDate.getTime() === yesterday.getTime()) {
    return "Yesterday";
  } else {
    // e.g. "Jun 17"
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
};

export function ChatSidebar({
  sessionToken,
  currentUser,
  activeConversationId,
  onSelectConversation,
  onLogout,
  shadowUserId,
  onOpenStory
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [pinnedConvIds, setPinnedConvIds] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const loadPinnedAndDrafts = () => {
    if (!currentUser?.id) return;
    try {
      const pinned = localStorage.getItem(`pinned_chats_${currentUser.id}`);
      setPinnedConvIds(pinned ? JSON.parse(pinned) : []);
    } catch {}
    try {
      const savedDrafts = localStorage.getItem(`drafts_${currentUser.id}`);
      setDrafts(savedDrafts ? JSON.parse(savedDrafts) : {});
    } catch {}
  };

  // Fetch active conversations list
  const fetchConversations = useCallback(async () => {
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      const res = await fetch("/api/chat/conversations", { headers });
      if (res.ok) {
        const data = await res.json();
        const mapped = data.map((conv: any) => ({
          ...conv,
          recipient: {
            ...conv.recipient,
            pfpUrl: conv.recipient.pfp_url || conv.recipient.pfpUrl
          }
        }));
        setConversations(mapped);
      }
    } catch (err) {
      console.error("Failed to load conversations:", err);
    } finally {
      setIsLoadingConversations(false);
    }
  }, [sessionToken, shadowUserId]);

  useEffect(() => {
    loadPinnedAndDrafts();

    const handleRelationChange = () => {
      loadPinnedAndDrafts();
      fetchConversations();
    };

    const handleMessagesChange = () => {
      fetchConversations();
    };

    window.addEventListener("ghost:pinned_chats_changed", handleRelationChange);
    window.addEventListener("ghost:drafts_changed", handleRelationChange);
    window.addEventListener("ghost:messages_changed", handleMessagesChange);
    window.addEventListener("hprime:contacts_changed", handleRelationChange);
    window.addEventListener("hprime:blocks_changed", handleRelationChange);

    return () => {
      window.removeEventListener("ghost:pinned_chats_changed", handleRelationChange);
      window.removeEventListener("ghost:drafts_changed", handleRelationChange);
      window.removeEventListener("ghost:messages_changed", handleMessagesChange);
      window.removeEventListener("hprime:contacts_changed", handleRelationChange);
      window.removeEventListener("hprime:blocks_changed", handleRelationChange);
    };
  }, [currentUser?.id, fetchConversations]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Real-time listener for incoming messages to update last message & unread badge
  useEffect(() => {
    if (!currentUser?.id) return;

    const channel = supabase
      .channel(`chat-sidebar-realtime-${currentUser.id}-${Math.random().toString(36).substring(2, 9)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        () => {
          fetchConversations();
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        () => {
          fetchConversations();
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages" },
        () => {
          fetchConversations();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversation_participants" },
        () => {
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser, fetchConversations]);

  // Handle Search Query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setIsSearching(true);
      try {
        const headers: Record<string, string> = {
          Authorization: `Bearer ${sessionToken}`,
        };
        if (shadowUserId) {
          headers["X-Shadow-As"] = shadowUserId;
        }

        const res = await fetch(`/api/contacts?search=${encodeURIComponent(searchQuery)}`, { headers });
        if (res.ok) {
          const data = await res.json();
          const mapped = data.map((u: any) => ({
            ...u,
            pfpUrl: u.pfp_url || u.pfpUrl
          }));
          setSearchResults(mapped);
        }
      } catch (err) {
        console.error("Search failed:", err);
      } finally {
        setIsSearching(false);
      }
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, sessionToken, shadowUserId]);

  // Start or open a conversation
  const handleStartChat = async (recipient: UserProfile) => {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      const res = await fetch("/api/chat/conversations", {
        method: "POST",
        headers,
        body: JSON.stringify({ recipientId: recipient.id }),
      });

      if (res.ok) {
        const data = await res.json();
        setSearchQuery("");
        setSearchResults([]);
        await fetchConversations();
        onSelectConversation(data.conversationId, recipient);
      }
    } catch (err) {
      console.error("Failed to start chat:", err);
    }
  };

  return (
    <div className="flex h-full w-full flex-col select-none bg-card/45 backdrop-blur-xs">
      
      {/* Top Premium Header Bar (Hidden on mobile, visible on desktop) */}
      <div className="px-4 py-3 hidden md:flex items-center justify-between border-b border-border/30 bg-card/65 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          {currentUser.pfpUrl ? (
            <div className="relative group">
              <div className="p-[2.5px] rounded-full bg-gradient-to-tr from-[#2481cc] via-indigo-500 to-purple-600 transition-all duration-300 shadow-sm">
                <div className="bg-card dark:bg-zinc-900 rounded-full p-[1.5px]">
                  <Avatar className="size-8.5 border border-border/5">
                    <AvatarImage src={currentUser.pfpUrl} alt={currentUser.name} />
                    <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold uppercase">
                      {currentUser.name.slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                </div>
              </div>
              {/* Online green indicator dot */}
              <div className="absolute bottom-0.5 right-0.5 size-2.5 bg-emerald-500 rounded-full border-2 border-background shadow-xs" />
            </div>
          ) : null}
          <div className="flex flex-col text-left">
            <span className="text-[13.5px] font-bold tracking-tight text-foreground">{currentUser.name}</span>
            <span className="text-[9.5px] text-muted-foreground/60 leading-none">@{currentUser.username}</span>
          </div>
        </div>
        
        <button
          onClick={onLogout}
          className="text-[10.5px] font-bold text-muted-foreground hover:text-destructive transition-colors px-2.5 py-1.5 rounded-lg hover:bg-accent/40"
          title="Sign out"
        >
          Sign Out
        </button>
      </div>

      {/* Search Input Bar */}
      <div className="px-3.5 py-2 bg-card/10 shrink-0">
        <div className="relative flex items-center">
          <SearchIcon className="absolute left-3 size-3.5 text-muted-foreground/50" />
          <Input
            placeholder="Search messages or people..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-8 h-[34px] bg-muted/30 border-transparent placeholder:text-muted-foreground/45 text-[12px] rounded-lg focus-visible:ring-1 focus-visible:ring-primary/45 focus-visible:border-transparent transition-all focus:bg-background/90"
          />
        </div>
      </div>

      {/* Main Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar">
        
        {/* ── STORIES HORIZONTAL ROW ── */}
        {searchQuery.trim() === "" && (
          <div className="py-2.5 px-3.5 border-b border-border/20 bg-muted/5 flex flex-col gap-2 shrink-0">
            <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest px-1">Stories</span>
            <div className="flex items-center gap-3.5 overflow-x-auto pb-1 scrollbar-none pt-0.5">
              {isLoadingConversations ? (
                <div className="flex items-center gap-2">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="size-11 rounded-full bg-muted/40 animate-pulse border border-border/10" />
                  ))}
                </div>
              ) : conversations.length === 0 ? (
                <p className="text-[10.5px] text-muted-foreground/50 italic px-1 font-normal">No stories active</p>
              ) : (
                conversations.map((conv) => {
                  const user = conv.recipient;
                  if (!user.pfpUrl) return null;
                  return (
                    <button
                      key={user.id}
                      onClick={() => onOpenStory?.(user)}
                      className="flex flex-col items-center shrink-0 gap-1 group relative focus:outline-none animate-in fade-in duration-200"
                    >
                      <div className="relative p-[2px] rounded-full bg-gradient-to-tr from-yellow-500 via-pink-500 to-purple-600 transition-all duration-300 group-hover:scale-105 active:scale-95 group-hover:rotate-6 shadow-sm">
                        <div className="bg-card dark:bg-zinc-900 rounded-full p-[1.5px]">
                          <Avatar className="size-10 border border-border/5">
                            {user.pfpUrl ? (
                              <AvatarImage src={user.pfpUrl} alt={user.name} />
                            ) : null}
                            <AvatarFallback className="text-[10.5px] bg-primary/10 text-primary font-bold uppercase">
                              {user.name.slice(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                        <div className="absolute bottom-0.5 right-0.5 size-3 bg-emerald-500 rounded-full border-2 border-background shadow-xs" />
                      </div>
                      <span className="text-[9px] font-semibold text-foreground/75 truncate w-14 text-center group-hover:text-primary transition-colors">
                        {user.name.split(" ")[0]}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
        
        {/* ── SEARCH RESULTS ── */}
        {searchQuery.trim() !== "" && (
          <div className="p-2.5 space-y-1 bg-muted/5">
            <div className="px-2 py-1 flex items-center justify-between">
              <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-wider">Search Results</span>
              {isSearching && <Loader2 className="size-3 text-muted-foreground animate-spin" />}
            </div>
            
            {searchResults.length === 0 && !isSearching && (
              <p className="text-[11px] text-muted-foreground text-center py-6">No users found</p>
            )}

            {searchResults.map((userResult) => (
              <button
                key={userResult.id}
                onClick={() => handleStartChat(userResult)}
                className="w-full flex items-center gap-3.5 px-3.5 py-3 rounded-2xl hover:bg-black/[0.015] dark:hover:bg-white/[0.015] transition-all text-left group select-none"
              >
                {userResult.pfpUrl ? (
                  <Avatar className="size-11 border-0 shadow-xs shrink-0">
                    <AvatarImage src={userResult.pfpUrl} alt={userResult.name} />
                    <AvatarFallback className={cn("text-[15px] text-white font-extrabold uppercase bg-gradient-to-br", getAvatarGradient(userResult.name))}>
                      {userResult.name.slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                ) : null}
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="truncate text-foreground text-[14.5px] font-semibold leading-tight">
                    {userResult.name}
                  </span>
                  <p className="text-[13px] text-muted-foreground/75 truncate font-normal leading-normal">
                    @{userResult.username}
                  </p>
                </div>
                <Plus className="size-4 shrink-0 text-muted-foreground/45 hover:text-primary transition-colors ml-2" />
              </button>
            ))}
          </div>
        )}

        {/* ── ACTIVE CONVERSATIONS ── */}
        {searchQuery.trim() === "" && (
          <div className="py-1">
            {isLoadingConversations ? (
              <div className="flex flex-col items-center justify-center py-16">
                <Loader2 className="size-5 text-primary/70 animate-spin" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center text-center py-16 px-4 gap-3 text-muted-foreground/60">
                <Compass className="size-7 opacity-50" />
                <p className="text-xs font-semibold">No active chats yet</p>
                <p className="text-[10px] leading-relaxed max-w-[190px]">
                  Use the search bar above to look up users and start texting.
                </p>
              </div>
            ) : (
              (() => {
                const sortedConversations = [...conversations].sort((a, b) => {
                  const aPinned = pinnedConvIds.includes(a.id);
                  const bPinned = pinnedConvIds.includes(b.id);
                  if (aPinned && !bPinned) return -1;
                  if (!aPinned && bPinned) return 1;

                  const timeA = a.lastMessage ? new Date(a.lastMessage.created_at).getTime() : new Date(a.createdAt).getTime();
                  const timeB = b.lastMessage ? new Date(b.lastMessage.created_at).getTime() : new Date(b.createdAt).getTime();
                  return timeB - timeA;
                });

                return sortedConversations.map((conv, index) => {
                  const isActive = activeConversationId === conv.id;
                  const lastMsg = conv.lastMessage;
                  
                  const draftText = drafts[conv.id];
                  const receivedMsg = conv.lastReceivedMessage;
                  let lastMsgText: React.ReactNode = "";
                  if (conv.isBlocked) {
                    lastMsgText = <span className="italic text-rose-500/70 font-medium">🚫 You blocked this user</span>;
                  } else if (conv.isBlockedByRecipient) {
                    lastMsgText = <span className="italic text-rose-500/70 font-medium">🚫 You have been blocked</span>;
                  } else if (draftText && draftText.trim()) {
                    lastMsgText = (
                      <>
                        <span className="text-[#2481cc] dark:text-[#5288c1] font-bold mr-1">Draft:</span>
                        <span className="text-foreground/85 font-medium">{draftText}</span>
                      </>
                    );
                  } else if (receivedMsg) {
                    if (receivedMsg.type === "text") lastMsgText = receivedMsg.content;
                    else if (receivedMsg.type === "voice") lastMsgText = "🎤 Voice Note";
                    else if (receivedMsg.type === "image") lastMsgText = "🖼 Photo Attachment";
                    else if (receivedMsg.type === "video_note") lastMsgText = "🎥 Video Note";
                    else lastMsgText = "📎 Attachment";
                  } else {
                    lastMsgText = <span className="italic text-muted-foreground/45 font-light">No messages received yet</span>;
                  }

                  const isOutgoing = lastMsg?.sender_id === currentUser.id;

                  return (
                    <div key={conv.id} className="w-full">
                      <button
                        onClick={() => onSelectConversation(conv.id, conv.recipient, conv.isBlocked, conv.isBlockedByRecipient, conv.isContact)}
                        className={cn(
                          "w-full flex items-center gap-3.5 px-3.5 py-3 rounded-none transition-all text-left relative group select-none",
                          isActive 
                            ? "bg-black/[0.03] dark:bg-white/[0.03]" 
                            : "hover:bg-black/[0.015] dark:hover:bg-white/[0.015]",
                          (conv.isBlocked || conv.isBlockedByRecipient) && "opacity-60 grayscale-[40%]"
                        )}
                      >
                        {/* Left Avatar with gradient fallback */}
                        {conv.recipient.pfpUrl ? (
                          <div className="relative shrink-0">
                            <Avatar className="size-11.5 border-0 shadow-xs">
                              <AvatarImage src={conv.recipient.pfpUrl} alt={conv.recipient.name} />
                              <AvatarFallback className={cn("text-[16px] text-white font-extrabold uppercase bg-gradient-to-br", getAvatarGradient(conv.recipient.name))}>
                                {conv.recipient.name.slice(0, 1)}
                              </AvatarFallback>
                            </Avatar>
                            {!(conv.isBlocked || conv.isBlockedByRecipient) && (
                              <div className="absolute bottom-0 right-0 size-3 bg-emerald-500 rounded-full border-2 border-background shadow-xs" />
                            )}
                          </div>
                        ) : null}
                        
                        {/* Right Content Column */}
                        <div className="flex-1 min-w-0 flex flex-col gap-1">
                          {/* Top Line: Name and Ticks + Date */}
                          <div className="flex justify-between items-center">
                            <span className="truncate text-foreground text-[14.5px] font-semibold flex items-center gap-1.5 leading-none">
                              {conv.recipient.name}
                              {(conv.isBlocked || conv.isBlockedByRecipient) && (
                                <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-500 uppercase tracking-wider shrink-0 border border-rose-500/20">Blocked</span>
                              )}
                              {pinnedConvIds.includes(conv.id) && (
                                <Pin className="size-3 text-[#2481cc] dark:text-[#5288c1] rotate-45 shrink-0 fill-current" />
                              )}
                            </span>
                            
                            <div className="flex items-center gap-1.5 shrink-0 select-none">
                              {isOutgoing && lastMsg && !draftText && (
                                <span className={cn("text-[13px] font-bold leading-none tracking-tighter", lastMsg.is_read ? "text-[#4caf50]" : "text-muted-foreground/35")}>
                                  {lastMsg.is_read ? "✓✓" : "✓"}
                                </span>
                              )}
                              <span className="text-[12px] text-muted-foreground/50 font-normal leading-none">
                                {formatDateTime(lastMsg ? lastMsg.created_at : conv.createdAt)}
                              </span>
                            </div>
                          </div>
                          
                          {/* Bottom Line: Message Preview and Unread Count */}
                          <div className="flex justify-between items-center">
                            <p className="text-[13.5px] text-muted-foreground/75 truncate font-normal leading-normal flex-1">
                              {lastMsgText}
                            </p>

                            {/* Unread badge count */}
                            {conv.unreadCount > 0 && (
                              <span className="ml-2 flex h-5 min-w-5 items-center justify-center rounded-md bg-[#4caf50] px-1.5 text-[10.5px] font-extrabold text-white leading-none shadow-xs shrink-0">
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      {/* Concentric iOS-style Divider Offset Line */}
                      {index < sortedConversations.length - 1 && (
                        <div className="h-[1px] bg-black/[0.04] dark:bg-white/[0.04]" style={{ marginLeft: "72px", marginRight: "16px" }} />
                      )}
                    </div>
                  );
                });
              })()
            )}
          </div>
        )}
      </div>

    </div>
  );
}
