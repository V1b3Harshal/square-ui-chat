"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { 
  User, 
  Settings, 
  Image as ImageIcon, 
  FileText, 
  Volume2, 
  ShieldCheck, 
  Bell, 
  BellOff, 
  Trash2, 
  Key, 
  Eye, 
  EyeOff, 
  Lock,
  ExternalLink,
  LogOut,
  MessageSquare,
  UserPlus,
  UserMinus,
  Ban,
  UserCheck,
  X,
  Save
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

interface UserProfile {
  id: string;
  username: string;
  name: string;
  role: string;
  pfpUrl: string | null;
  bio: string | null;
}

interface ReplyTo { id: string; content: string; sender: "user" | "ai"; }

interface Message {
  payload?: any;
  id: string;
  content: string;
  sender: "user" | "ai";
  timestamp: Date;
  imageUrl?: string;
  audioUrl?: string;
  videoUrl?: string;
  type?: string;
  viewOnce?: boolean;
  isOpened?: boolean;
  isDeleted?: boolean;
  isAdminVisibleDeleted?: boolean;
  isAdminVisibleExpired?: boolean;
  reaction?: string | null;
  aiReaction?: string | null;
  isRead?: boolean;
  isEdited?: boolean;
  replyTo?: ReplyTo;
}

interface ChatRightPanelProps {
  currentUser: UserProfile;
  recipient: UserProfile | null;
  messages: Message[];
  onLogout?: () => void;
  onStartChat?: (user: any) => void;
  sessionToken?: string | null;
  onDeleteMessage?: (id: string) => void;
  onViewMedia?: (id: string) => void;
  shadowUserId?: string;
  initialIsBlocked?: boolean;
  initialIsBlockedByRecipient?: boolean;
  initialIsContact?: boolean;
  onClose?: () => void;
}

export function ChatRightPanel({
  currentUser,
  recipient,
  messages,
  onLogout,
  onStartChat,
  sessionToken,
  onDeleteMessage,
  onViewMedia,
  shadowUserId,
  initialIsBlocked,
  initialIsBlockedByRecipient,
  initialIsContact,
  onClose
}: ChatRightPanelProps) {
  const [notificationsMuted, setNotificationsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(initialIsBlocked || false);
  const [isBlockedByRecipient, setIsBlockedByRecipient] = useState(initialIsBlockedByRecipient || false);
  const [isContact, setIsContact] = useState(initialIsContact || false);

  // Sync state if initial relationship props change
  useEffect(() => {
    if (initialIsBlocked !== undefined) setIsBlocked(initialIsBlocked);
    if (initialIsBlockedByRecipient !== undefined) setIsBlockedByRecipient(initialIsBlockedByRecipient);
    if (initialIsContact !== undefined) setIsContact(initialIsContact);
  }, [initialIsBlocked, initialIsBlockedByRecipient, initialIsContact]);
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [mnemonicText, setMnemonicText] = useState<string | null>(null);
  const [expandedAvatarUrl, setExpandedAvatarUrl] = useState<string | null>(null);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [deleteChatOnBlock, setDeleteChatOnBlock] = useState(false);

  // Profile fields & updating states
  const [displayName, setDisplayName] = useState(currentUser?.name || "");
  const [bioText, setBioText] = useState("");
  const [pfpUrlVal, setPfpUrlVal] = useState(currentUser?.pfpUrl || "");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Privacy settings states
  const [forwardProfileVisibility, setForwardProfileVisibility] = useState(true);
  const [dmSearch, setDmSearch] = useState<"everyone" | "contacts_only" | "nobody">("everyone");
  const [pfpVisibility, setPfpVisibility] = useState<"everyone" | "contacts_only" | "nobody">("everyone");
  const [bioVisibility, setBioVisibility] = useState<"everyone" | "contacts_only" | "nobody">("everyone");
  const [disappearingDefault, setDisappearingDefault] = useState<"off" | "view_once">("off");

  // Sync profile details on mount or user change
  useEffect(() => {
    if (currentUser) {
      setDisplayName(currentUser.name || "");
      setPfpUrlVal(currentUser.pfpUrl || "");

      const rawBio = currentUser.bio || "";
      const parts = rawBio.split("|||privacy:");
      setBioText(parts[0] || "");
      if (parts.length >= 2) {
        try {
          const parsed = JSON.parse(parts[1]);
          setForwardProfileVisibility(parsed.forwardProfileVisibility !== false);
          setDmSearch(parsed.dmSearch || "everyone");
          setPfpVisibility(parsed.pfpVisibility || "everyone");
          setBioVisibility(parsed.bioVisibility || "everyone");
          setDisappearingDefault(parsed.disappearingDefault || "off");
        } catch {
          setForwardProfileVisibility(true);
          setDmSearch("everyone");
          setPfpVisibility("everyone");
          setBioVisibility("everyone");
          setDisappearingDefault("off");
        }
      } else {
        setForwardProfileVisibility(true);
        setDmSearch("everyone");
        setPfpVisibility("everyone");
        setBioVisibility("everyone");
        setDisappearingDefault("off");
      }
    }
  }, [currentUser]);

  const handleSaveProfile = async () => {
    if (!sessionToken) return;
    if (!displayName.trim() || displayName.trim().length < 2) {
      alert("Display name must be at least 2 characters");
      return;
    }

    setIsUpdatingProfile(true);
    try {
      const privacySettings = {
        forwardProfileVisibility,
        dmSearch,
        pfpVisibility,
        bioVisibility,
        disappearingDefault
      };
      const compositeBio = `${bioText.trim()}|||privacy:${JSON.stringify(privacySettings)}`;

      const res = await fetch("/api/auth/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify({
          name: displayName,
          bio: compositeBio,
          pfpUrl: pfpUrlVal || null
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to save profile settings");
      }

      const data = await res.json();
      window.dispatchEvent(new CustomEvent("hprime:user_updated", { detail: data.user }));
      alert("Profile and privacy settings saved successfully!");
    } catch (err: any) {
      console.error(err);
      alert(err.message);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const formatSharedMediaDate = (dateVal: Date | string) => {
    const d = new Date(dateVal);
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  const handleViewInChat = (msgId: string) => {
    const el = document.getElementById(`msg-${msgId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const bubble = el.querySelector(".message-bubble");
      if (bubble) {
        bubble.classList.add("!bg-[#bce0fc]/70", "dark:!bg-[#2b5278]/80", "duration-[0ms]");
        setTimeout(() => {
          bubble.classList.remove("duration-[0ms]");
          bubble.classList.add("duration-[1000ms]");
          bubble.classList.remove("!bg-[#bce0fc]/70", "dark:!bg-[#2b5278]/80");
          setTimeout(() => {
            bubble.classList.remove("duration-[1000ms]");
          }, 1000);
        }, 50);
      }
    }
  };

  const handleDeleteFile = async (messageId: string) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/chat/messages?messageId=${messageId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });
      if (res.ok) {
        if (onDeleteMessage) {
          onDeleteMessage(messageId);
        }
        window.dispatchEvent(new Event("ghost:messages_changed"));
      }
    } catch (e) {
      console.error("Failed to delete shared file:", e);
    }
  };

  // Synchronize contact and block states
  const loadRelationStates = async () => {
    if (!recipient?.id || !sessionToken) return;
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      const blockRes = await fetch("/api/blocks", { headers });
      if (blockRes.ok) {
        const blockData = await blockRes.json();
        setIsBlocked((blockData.blockedIds || []).includes(recipient.id));
        setIsBlockedByRecipient((blockData.blockerIds || []).includes(recipient.id));
      }

      const contactRes = await fetch("/api/contacts", { headers });
      if (contactRes.ok) {
        const contactData = await contactRes.json();
        setIsContact(contactData.some((u: any) => u.id === recipient.id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const [activeRecipientProfile, setActiveRecipientProfile] = useState<any>(recipient);

  useEffect(() => {
    if (recipient?.id && sessionToken) {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }
      fetch(`/api/contacts?contactId=${recipient.id}`, { headers })
        .then(res => res.json())
        .then(data => {
          if (data && !data.error) {
            setActiveRecipientProfile(data);
          } else {
            setActiveRecipientProfile(recipient);
          }
        })
        .catch(() => {
          setActiveRecipientProfile(recipient);
        });
    } else {
      setActiveRecipientProfile(recipient);
    }
  }, [recipient?.id, sessionToken, shadowUserId]);

  useEffect(() => {
    loadRelationStates();

    const handleRelationUpdate = () => {
      loadRelationStates();
    };

    window.addEventListener("hprime:contacts_changed", handleRelationUpdate);
    window.addEventListener("hprime:blocks_changed", handleRelationUpdate);

    // Muted check
    if (recipient?.id) {
      try {
        const mutedStr = localStorage.getItem("muted_users");
        const mutedList = mutedStr ? JSON.parse(mutedStr) : [];
        setNotificationsMuted(mutedList.includes(recipient.id));
      } catch {}
    }

    return () => {
      window.removeEventListener("hprime:contacts_changed", handleRelationUpdate);
      window.removeEventListener("hprime:blocks_changed", handleRelationUpdate);
    };
  }, [recipient?.id, sessionToken]);

  useEffect(() => {
    if (!currentUser?.id || !recipient?.id) return;

    const currentUserId = shadowUserId || currentUser.id;
    const channel = supabase
      .channel(`right-panel-blocks-sync-${recipient.id}-${Math.random().toString(36).substring(2, 9)}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_blocks"
        },
        (payload) => {
          const block = payload.new as any || payload.old as any;
          if (block && (
            (block.blocker_id === currentUserId && block.blocked_id === recipient.id) ||
            (block.blocker_id === recipient.id && block.blocked_id === currentUserId)
          )) {
            loadRelationStates();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [recipient?.id, currentUser?.id, shadowUserId]);

  // Retrieve user's mnemonic from local storage if available
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedMnemonic = localStorage.getItem("ghost:mnemonic") || localStorage.getItem("sessionToken");
      if (savedMnemonic) {
        setMnemonicText(savedMnemonic);
      }
    }
  }, []);

  const handleToggleMute = () => {
    if (!recipient?.id) return;
    try {
      const mutedKey = "muted_users";
      const mutedStr = localStorage.getItem(mutedKey);
      const mutedList = mutedStr ? JSON.parse(mutedStr) : [];
      let updatedList = [];
      if (notificationsMuted) {
        updatedList = mutedList.filter((id: string) => id !== recipient.id);
        setNotificationsMuted(false);
      } else {
        updatedList = [...mutedList, recipient.id];
        setNotificationsMuted(true);
      }
      localStorage.setItem(mutedKey, JSON.stringify(updatedList));
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleBlock = async () => {
    if (!recipient?.id || !sessionToken) return;
    if (isBlocked) {
      await performBlockToggle(false);
    } else {
      setShowBlockConfirm(true);
    }
  };

  const performBlockToggle = async (deleteHistory: boolean) => {
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      if (deleteHistory) {
        const convRes = await fetch("/api/chat/conversations", { headers });
        if (convRes.ok) {
          const convs = await convRes.json();
          const activeConv = convs.find((c: any) => c.recipient?.id === recipient?.id);
          if (activeConv) {
            await fetch(`/api/chat/conversations?conversationId=${activeConv.id}&deleteForBoth=true`, {
              method: "DELETE",
              headers
            });
            window.dispatchEvent(new Event("ghost:messages_changed"));
          }
        }
      }

      const res = await fetch("/api/blocks", {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ targetId: recipient?.id })
      });
      if (res.ok) {
        const data = await res.json();
        setIsBlocked(data.blocked);
        window.dispatchEvent(new Event("hprime:blocks_changed"));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setShowBlockConfirm(false);
      setDeleteChatOnBlock(false);
    }
  };

  const handleToggleContact = async () => {
    if (!recipient?.id || !sessionToken) return;
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      if (isContact) {
        const res = await fetch(`/api/contacts?contactId=${recipient.id}`, {
          method: "DELETE",
          headers
        });
        if (res.ok) {
          setIsContact(false);
          window.dispatchEvent(new Event("hprime:contacts_changed"));
        }
      } else {
        const res = await fetch("/api/contacts", {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ contactId: recipient.id })
        });
        if (res.ok) {
          setIsContact(true);
          window.dispatchEvent(new Event("hprime:contacts_changed"));
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const sharedFilesAndMedia = messages.filter((msg) => (msg.imageUrl || msg.audioUrl || msg.videoUrl) && !msg.isDeleted && !msg.viewOnce);

  return (
    <div className="w-full h-full flex flex-col select-none">
      {/* Panel Header */}
      <div className="h-14 border-b border-border/20 px-5 flex items-center justify-between">
        <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
          {recipient ? <User className="size-4 text-primary" /> : <Settings className="size-4 text-primary" />}
          {recipient ? "Contact Info" : "Settings"}
        </h2>
        {onClose && (
          <button
            onClick={onClose}
            className="size-8.5 rounded-full hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-all flex items-center justify-center shrink-0"
            title="Close"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {recipient ? (
          /* ── ACTIVE RECIPIENT MODE ── */
          (() => {
            const recipientProfile = activeRecipientProfile || recipient;
            return (
              <>
                {/* Big Avatar Card */}
                <div className="flex flex-col items-center text-center p-4 rounded-3xl bg-secondary/10 border border-border/30">
                  <Avatar 
                    onClick={() => recipientProfile.pfpUrl && !isBlockedByRecipient && setExpandedAvatarUrl(recipientProfile.pfpUrl)}
                    className={cn(
                      "size-20 border-2 border-primary/20 shadow-md mb-3 transition-transform duration-200 select-none",
                      (recipientProfile.pfpUrl && !isBlockedByRecipient) ? "hover:scale-105 active:scale-95 cursor-pointer" : ""
                    )}
                  >
                    {(recipientProfile.pfpUrl && !isBlockedByRecipient) ? (
                      <AvatarImage src={recipientProfile.pfpUrl} alt={recipientProfile.name} />
                    ) : null}
                    <AvatarFallback className="text-xl bg-primary/10 text-primary font-bold">
                      {recipientProfile.name?.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="font-bold text-base text-foreground leading-tight">{recipientProfile.name}</h3>
                  <span className="text-xs text-muted-foreground font-medium mt-0.5">
                    {isBlockedByRecipient ? "Offline" : `@${recipientProfile.username}`}
                  </span>
                  
                  <div className="mt-2.5 px-3 py-0.5 rounded-md text-[10px] font-bold bg-primary/10 text-primary uppercase tracking-widest">
                    {recipientProfile.role}
                  </div>
                  {onStartChat && !recipientProfile.isForwardHidden && (
                    <button
                      onClick={() => onStartChat(recipientProfile)}
                      className="w-full py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all active:scale-[0.98] font-bold text-[11px] flex items-center justify-center gap-1.5 mt-3.5 shadow-sm"
                    >
                      <MessageSquare className="size-3.5" />
                      Message
                    </button>
                  )}
                </div>

            {/* About / Bio */}
            <div className="space-y-1.5 px-1">
              <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">About</h4>
              <p className="text-xs text-foreground bg-secondary/20 border border-border/30 px-3.5 py-3 rounded-2xl leading-relaxed whitespace-pre-wrap">
                {isBlockedByRecipient ? "Hey there! I am using Hprime Messenger." : (recipientProfile.bio || "Hey there! I am using Hprime Messenger.")}
              </p>
            </div>

            {/* Options List */}
            <div className="space-y-1.5">
              {/* Add/Remove Contact */}
              {sessionToken && !isBlockedByRecipient && (
                <button 
                  onClick={handleToggleContact}
                  className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-secondary/40 text-left transition-colors text-xs font-semibold text-foreground"
                >
                  <div className="flex items-center gap-2.5">
                    {isContact ? (
                      <>
                        <UserMinus className="size-4 text-destructive" />
                        <span>Remove Contact</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="size-4 text-emerald-500" />
                        <span>Add to Contacts</span>
                      </>
                    )}
                  </div>
                  <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                    {isContact ? "Saved" : "Add"}
                  </div>
                </button>
              )}

              {/* Mute Notifications */}
              <button 
                onClick={handleToggleMute}
                className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-secondary/40 text-left transition-colors text-xs font-semibold text-foreground"
              >
                <div className="flex items-center gap-2.5">
                  {notificationsMuted ? <BellOff className="size-4 text-amber-500" /> : <Bell className="size-4 text-muted-foreground" />}
                  <span>Mute Notifications</span>
                </div>
                <div className="size-3.5 rounded-full border border-border flex items-center justify-center p-0.5">
                  {notificationsMuted && <div className="size-full rounded-full bg-primary" />}
                </div>
              </button>

              {/* Block/Unblock Contact */}
              <button 
                onClick={handleToggleBlock}
                className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-secondary/40 text-left transition-colors text-xs font-semibold text-foreground"
              >
                <div className="flex items-center gap-2.5">
                  {isBlocked ? (
                    <>
                      <UserCheck className="size-4 text-emerald-500" />
                      <span>Unblock Contact</span>
                    </>
                  ) : (
                    <>
                      <Ban className="size-4 text-destructive" />
                      <span>Block Contact</span>
                    </>
                  )}
                </div>
                <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                  {isBlocked ? "Blocked" : "Block"}
                </div>
              </button>
            </div>

            <Separator className="bg-border/60" />

            {/* Shared Files & Media Section */}
            <div className="space-y-2.5">
              <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1 flex items-center justify-between">
                <span>Shared Files & Media</span>
                <span className="text-[9px] font-mono opacity-80">({sharedFilesAndMedia.length})</span>
              </h4>

              {isBlockedByRecipient || sharedFilesAndMedia.length === 0 ? (
                <div className="text-center py-6 text-[11px] text-muted-foreground italic bg-secondary/10 border border-dashed border-border/40 rounded-2xl">
                  No files or media shared.
                </div>
              ) : (
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {sharedFilesAndMedia.map((msg) => {
                    const isImage = !!msg.imageUrl;
                    const isAudio = !!msg.audioUrl;
                    const isVideo = !!msg.videoUrl;
                    
                    let mediaType = "File";
                    if (isImage) mediaType = "Photo";
                    else if (isAudio) mediaType = "Voice Note";
                    else if (isVideo) mediaType = "Video";

                    return (
                      <div 
                        key={msg.id} 
                        className="flex items-center justify-between p-2 rounded-2xl bg-secondary/15 hover:bg-secondary/35 border border-border/10 transition-colors group"
                      >
                        <div 
                          onClick={() => {
                            if (isImage || isVideo) onViewMedia?.(msg.id);
                          }}
                          className={cn(
                            "flex items-center gap-2.5 min-w-0 flex-1",
                            (isImage || isVideo) && "cursor-pointer hover:opacity-80 transition-opacity"
                          )}
                        >
                          {/* Thumbnail / Icon preview */}
                          <div className="size-10 rounded-lg bg-muted/40 border border-border/30 overflow-hidden flex items-center justify-center shrink-0">
                            {isImage && (
                              <img 
                                src={msg.imageUrl} 
                                alt="shared img" 
                                className="size-full object-cover"
                              />
                            )}
                            {isVideo && (
                              <div className="size-full bg-zinc-950 flex items-center justify-center relative">
                                <video 
                                  src={msg.videoUrl} 
                                  className="size-full object-cover opacity-70"
                                />
                                <span className="absolute text-[8px] font-bold bg-black/60 px-1 py-0.5 rounded text-white scale-75">MP4</span>
                              </div>
                            )}
                            {isAudio && (
                              <Volume2 className="size-4.5 text-primary" />
                            )}
                          </div>

                          {/* Info */}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-foreground truncate leading-normal">
                              {msg.content || mediaType}
                            </p>
                            <span className="text-[10px] text-muted-foreground/60 block leading-tight mt-0.5 font-medium">
                              {mediaType} • {formatSharedMediaDate(msg.timestamp)}
                            </span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity pl-2 shrink-0">
                          <button
                            onClick={() => handleViewInChat(msg.id)}
                            className="p-1.5 hover:bg-primary/10 rounded-lg text-muted-foreground hover:text-primary transition-colors"
                            title="View in Chat"
                          >
                            <MessageSquare className="size-3.5" />
                          </button>
                          
                          {sessionToken && (
                            <button
                              onClick={() => handleDeleteFile(msg.id)}
                              className="p-1.5 hover:bg-destructive/10 rounded-lg text-muted-foreground hover:text-destructive transition-colors"
                              title="Delete File"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
            );
          })()
        ) : (
          /* ── CURRENT USER / APP SETTINGS MODE ── */
          <>
            {/* Current User Summary */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-secondary/20 border border-border/30">
              <Avatar 
                onClick={() => currentUser.pfpUrl && setExpandedAvatarUrl(currentUser.pfpUrl)}
                className={cn(
                  "size-11 border border-border/40 transition-transform duration-200 select-none",
                  currentUser.pfpUrl ? "hover:scale-105 active:scale-95 cursor-pointer" : ""
                )}
              >
                {currentUser.pfpUrl ? (
                  <AvatarImage src={currentUser.pfpUrl} alt={currentUser.name} />
                ) : null}
                <AvatarFallback className="text-xs bg-primary/10 text-primary font-bold">
                  {currentUser.name?.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-sm text-foreground truncate">{currentUser.name}</h3>
                <span className="text-[11px] text-muted-foreground block truncate">@{currentUser.username}</span>
              </div>
            </div>

            {/* Profile Editing Card */}
            <div className="space-y-4 bg-secondary/15 border border-border/20 p-4 rounded-2xl">
              <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1 flex items-center gap-1.5">
                <User className="size-3.5 text-primary" />
                <span>Edit Profile Details</span>
              </h4>
              
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase px-1">Display Name</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2 rounded-lg bg-background border border-border/80 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-foreground"
                    placeholder="Enter display name..."
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase px-1">Bio / Status</label>
                  <textarea
                    value={bioText}
                    onChange={(e) => setBioText(e.target.value)}
                    className="w-full text-xs font-medium px-3 py-2 rounded-lg bg-background border border-border/80 focus:border-primary focus:ring-1 focus:ring-primary outline-none resize-none h-16 transition-all text-foreground"
                    placeholder="Enter status/bio..."
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase px-1">Profile Photo URL</label>
                  <input
                    type="text"
                    value={pfpUrlVal}
                    onChange={(e) => setPfpUrlVal(e.target.value)}
                    className="w-full text-xs font-medium px-3 py-2 rounded-lg bg-background border border-border/80 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-foreground"
                    placeholder="Image URL (e.g. https://...)"
                  />
                </div>
              </div>
            </div>

            {/* Privacy Configurations Card */}
            <div className="space-y-4 bg-secondary/15 border border-border/20 p-4 rounded-2xl">
              <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1 flex items-center gap-1.5">
                <Lock className="size-3.5 text-rose-500" />
                <span>Privacy & Security</span>
              </h4>

              <div className="space-y-3.5">
                {/* Discovery Toggle */}
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <label className="text-xs font-bold text-foreground">Discovery via Forwards</label>
                    <p className="text-[9.5px] text-muted-foreground leading-snug">Allow other users to navigate to your profile from forwarded messages.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForwardProfileVisibility(!forwardProfileVisibility)}
                    className={cn(
                      "px-3 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer shrink-0",
                      forwardProfileVisibility 
                        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                        : "bg-destructive/10 border-destructive/20 text-destructive"
                    )}
                  >
                    {forwardProfileVisibility ? "Enabled" : "Disabled"}
                  </button>
                </div>

                {/* DM / Search Dropdown */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase px-1">DM & Search Permission</label>
                  <select
                    value={dmSearch}
                    onChange={(e: any) => setDmSearch(e.target.value)}
                    className="w-full text-xs font-semibold px-2 py-1.5 rounded-lg bg-background border border-border/80 outline-none cursor-pointer text-foreground"
                  >
                    <option value="everyone">Everyone</option>
                    <option value="contacts_only">Contacts Only</option>
                    <option value="nobody">Nobody</option>
                  </select>
                  <p className="text-[9px] text-muted-foreground leading-normal px-1">Controls who can search for your profile and start direct chats with you.</p>
                </div>

                {/* Profile Photo visibility Dropdown */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase px-1">Profile Photo Visibility</label>
                  <select
                    value={pfpVisibility}
                    onChange={(e: any) => setPfpVisibility(e.target.value)}
                    className="w-full text-xs font-semibold px-2 py-1.5 rounded-lg bg-background border border-border/80 outline-none cursor-pointer text-foreground"
                  >
                    <option value="everyone">Everyone</option>
                    <option value="contacts_only">Contacts Only</option>
                    <option value="nobody">Nobody</option>
                  </select>
                </div>

                {/* Bio Visibility Dropdown */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase px-1">Bio / About Visibility</label>
                  <select
                    value={bioVisibility}
                    onChange={(e: any) => setBioVisibility(e.target.value)}
                    className="w-full text-xs font-semibold px-2 py-1.5 rounded-lg bg-background border border-border/80 outline-none cursor-pointer text-foreground"
                  >
                    <option value="everyone">Everyone</option>
                    <option value="contacts_only">Contacts Only</option>
                    <option value="nobody">Nobody</option>
                  </select>
                </div>

                {/* Default Disappearing Mode Dropdown */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase px-1">Default Disappearing Mode</label>
                  <select
                    value={disappearingDefault}
                    onChange={(e: any) => setDisappearingDefault(e.target.value)}
                    className="w-full text-xs font-semibold px-2 py-1.5 rounded-lg bg-background border border-border/80 outline-none cursor-pointer text-foreground"
                  >
                    <option value="off">Off</option>
                    <option value="view_once">View Once (Default enabled)</option>
                  </select>
                  <p className="text-[9px] text-muted-foreground leading-normal px-1">Initializes all new conversations with disappearing mode enabled automatically.</p>
                </div>
              </div>
            </div>

            {/* Save Settings Trigger Button */}
            <button
              onClick={handleSaveProfile}
              disabled={isUpdatingProfile}
              className="w-full flex items-center justify-center gap-2 p-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all text-xs font-bold shadow-xs cursor-pointer hover:scale-[1.01] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="size-4" />
              {isUpdatingProfile ? "Saving configurations..." : "Save Profile & Privacy Settings"}
            </button>

            {/* Mnemonic Passphrase Vault */}
            {mnemonicText && (
              <div className="space-y-2">
                <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1 flex items-center gap-1.5">
                  <Key className="size-3 text-amber-500" />
                  <span>Backup Passphrase</span>
                </h4>
                <div className="bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 p-3.5 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-xs text-amber-600 dark:text-amber-400 font-bold">
                    <span className="flex items-center gap-1.5">
                      <Lock className="size-3.5" />
                      Secure Vault
                    </span>
                    <button 
                      onClick={() => setShowMnemonic(!showMnemonic)}
                      className="p-1 hover:bg-amber-500/10 rounded-md transition-colors"
                      title={showMnemonic ? "Hide Passphrase" : "Reveal Passphrase"}
                    >
                      {showMnemonic ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  </div>
                  
                  {showMnemonic ? (
                    <p className="text-xs font-mono select-all bg-background/80 border border-amber-500/10 px-3 py-2 rounded-lg text-foreground font-semibold leading-relaxed break-all">
                      {mnemonicText}
                    </p>
                  ) : (
                    <div className="h-8 flex items-center justify-center border border-dashed border-amber-500/20 rounded-lg bg-background/30 text-[10px] text-muted-foreground font-bold tracking-widest">
                      ••••••••••••••••••••••••
                    </div>
                  )}
                  <p className="text-[9.5px] text-muted-foreground leading-normal">
                    This passphrase is used to decrypt your local chat logs. Keep it safe; it cannot be recovered.
                  </p>
                </div>
              </div>
            )}

            {/* App Version Info */}
            <div className="text-center py-1 select-none">
              <span className="text-[10px] text-muted-foreground/45 font-medium">Hprime Messenger v2.2.0 (Alpha)</span>
            </div>

            {/* Resource Links */}
            <div className="space-y-1">
              <a 
                href="/manifest.json" 
                target="_blank" 
                className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-secondary/40 text-left transition-colors text-xs font-semibold text-foreground"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="size-4 text-muted-foreground" />
                  <span>PWA Manifest</span>
                </div>
                <ExternalLink className="size-3 text-muted-foreground" />
              </a>
            </div>

            {/* Logout Action (Mobile/Settings) */}
            {onLogout && (
              <button 
                onClick={onLogout}
                className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-destructive/10 text-left transition-colors text-xs font-semibold text-destructive mt-3"
              >
                <div className="flex items-center gap-2.5">
                  <LogOut className="size-4 text-destructive" />
                  <span>Sign Out Session</span>
                </div>
              </button>
            )}
          </>
        )}
      </div>

      {expandedAvatarUrl && (
        <div 
          className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setExpandedAvatarUrl(null)}
        >
          <div 
            className="relative max-w-[90vw] max-h-[85vh] rounded-3xl overflow-hidden border border-border/40 shadow-2xl bg-background flex flex-col items-center justify-center animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <img 
              src={expandedAvatarUrl} 
              alt="profile avatar" 
              className="max-w-full max-h-[75vh] object-contain rounded-t-3xl"
            />
            {/* Close Button overlay */}
            <button 
              onClick={() => setExpandedAvatarUrl(null)}
              className="absolute top-4 right-4 size-9 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors border border-white/10"
              title="Close"
            >
              <X className="size-5" />
            </button>
            {/* Context/Metadata overlay at bottom of lightbox */}
            <div className="w-full bg-card px-5 py-4 text-center border-t border-border/30">
              <p className="text-foreground font-bold text-sm">
                {recipient && expandedAvatarUrl === (activeRecipientProfile?.pfpUrl || recipient.pfpUrl) ? (activeRecipientProfile?.name || recipient.name) : currentUser.name}
              </p>
              <p className="text-muted-foreground text-xs">
                {recipient && expandedAvatarUrl === (activeRecipientProfile?.pfpUrl || recipient.pfpUrl) ? `@${activeRecipientProfile?.username || recipient.username}` : `@${currentUser.username}`}
              </p>
            </div>
          </div>
        </div>
      )}

      {showBlockConfirm && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/35 animate-in fade-in duration-200">
          <div 
            className="fixed inset-0" 
            onClick={() => {
              setShowBlockConfirm(false);
              setDeleteChatOnBlock(false);
            }} 
          />
          <div className="relative w-full max-w-[270px] rounded-[22px] bg-background/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-border/10 shadow-2xl z-[10000] overflow-hidden flex flex-col text-center animate-in zoom-in-95 duration-200">
            <div className="pt-5 px-4 pb-4.5 flex flex-col items-center">
              <Ban className="size-6 text-destructive mb-2" />
              <h3 className="text-[15.5px] font-bold text-foreground leading-tight">
                Block {activeRecipientProfile?.name || recipient?.name || 'User'}?
              </h3>
              <p className="text-[11.5px] text-muted-foreground mt-1.5 leading-normal">
                You will no longer receive their messages. You can choose to keep or erase your chat history.
              </p>
            </div>
            
            <div className="flex flex-col border-t border-border/15">
              <button
                type="button"
                onClick={() => performBlockToggle(true)}
                className="w-full h-11 text-destructive font-semibold hover:bg-muted/50 active:bg-muted/70 transition-colors text-[13.5px] flex items-center justify-center cursor-pointer border-b border-border/10 focus:outline-none"
              >
                Block & Clear Chat
              </button>

              <button
                type="button"
                onClick={() => performBlockToggle(false)}
                className="w-full h-11 text-destructive font-medium hover:bg-muted/50 active:bg-muted/70 transition-colors text-[13.5px] flex items-center justify-center cursor-pointer border-b border-border/10 focus:outline-none"
              >
                Block Only
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowBlockConfirm(false);
                  setDeleteChatOnBlock(false);
                }}
                className="w-full h-11 text-primary font-bold hover:bg-muted/50 active:bg-muted/70 transition-colors text-[13.5px] flex items-center justify-center cursor-pointer focus:outline-none"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
