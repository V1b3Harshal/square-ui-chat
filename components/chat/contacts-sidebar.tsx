"use client";

import { useState, useEffect } from "react";
import { Search, Users, MessageSquare, User, Loader2, Ban, UserCheck, Contact, UserX } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Generate premium fallback gradient based on user's name
const getAvatarGradient = (name: string) => {
  const charCode = name.charCodeAt(0) || 0;
  const gradients = [
    "from-orange-400 to-amber-500",
    "from-pink-500 to-rose-500",
    "from-purple-500 to-indigo-600",
    "from-blue-400 to-sky-500",
    "from-emerald-400 to-teal-500"
  ];
  return gradients[charCode % gradients.length];
};

interface UserProfile {
  id: string;
  username: string;
  name: string;
  role: string;
  pfpUrl: string | null;
  bio: string | null;
}

interface ContactsSidebarProps {
  sessionToken: string;
  shadowUserId?: string;
  onStartChat: (user: UserProfile) => Promise<void>;
  onSelectProfile?: (user: UserProfile) => void;
}

export function ContactsSidebar({
  sessionToken,
  shadowUserId,
  onStartChat,
  onSelectProfile
}: ContactsSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [contacts, setContacts] = useState<UserProfile[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load contacts list and blocked list
  const fetchContacts = async () => {
    setIsLoading(true);
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      const res = await fetch("/api/contacts", { headers });
      if (res.ok) {
        const data = await res.json();
        // Map backend schema (pfp_url) to frontend camelCase if needed
        const mapped = data.map((u: any) => ({
          id: u.id,
          username: u.username,
          name: u.name,
          role: u.role || "user",
          pfpUrl: u.pfp_url || u.pfpUrl,
          bio: u.bio
        }));
        setContacts(mapped);
      }

      const blockRes = await fetch("/api/blocks", { headers });
      if (blockRes.ok) {
        const blockData = await blockRes.json();
        const mappedBlocked = (blockData.blockedUsers || []).map((u: any) => ({
          id: u.id,
          username: u.username,
          name: u.name,
          role: u.role || "user",
          pfpUrl: u.pfp_url || u.pfpUrl,
          bio: u.bio
        }));
        setBlockedUsers(mappedBlocked);
      }
    } catch (err) {
      console.error("Load contacts failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickUnblock = async (targetId: string) => {
    try {
      const res = await fetch("/api/blocks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify({ targetId })
      });
      if (res.ok) {
        window.dispatchEvent(new Event("hprime:blocks_changed"));
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchContacts();

    const handleContactsUpdate = () => {
      fetchContacts();
    };

    window.addEventListener("hprime:contacts_changed", handleContactsUpdate);
    window.addEventListener("hprime:blocks_changed", handleContactsUpdate);

    return () => {
      window.removeEventListener("hprime:contacts_changed", handleContactsUpdate);
      window.removeEventListener("hprime:blocks_changed", handleContactsUpdate);
    };
  }, [sessionToken, shadowUserId]);

  const filteredContacts = contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full h-full flex flex-col select-none">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-border/20 space-y-3">
        <div>
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <Users className="size-4 text-primary" />
            My Contacts
          </h3>
          <p className="text-[10px] text-muted-foreground mt-0.5 font-medium">
            Browse and message your saved connections
          </p>
        </div>

        <div className="relative flex items-center">
          <Search className="absolute left-3 size-4 text-muted-foreground" />
          <Input
            placeholder="Filter contacts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 h-[34px] bg-muted/40 placeholder:text-xs text-xs focus-visible:ring-1 focus-visible:ring-primary"
          />
        </div>
      </div>

      {/* Contacts List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="size-5 text-primary/70 animate-spin" />
          </div>
        ) : filteredContacts.length === 0 ? (
          <div className="text-center py-12 text-xs text-muted-foreground italic px-4">
            {contacts.length === 0
              ? "No contacts added yet. Search directory in Discover to add connections!"
              : "No contacts match your query."}
          </div>
        ) : (
          filteredContacts.map((profile) => (
            <div
              key={profile.id}
              className="w-full flex items-center justify-between p-2.5 rounded-2xl hover:bg-black/[0.015] dark:hover:bg-white/[0.015] transition-all text-left group select-none"
            >
              <div
                onClick={() => onSelectProfile?.(profile)}
                className="flex items-center gap-3.5 min-w-0 flex-1 cursor-pointer transition-opacity hover:opacity-90"
              >
                {profile.pfpUrl ? (
                  <Avatar className="size-11 border-0 shadow-xs shrink-0">
                    <AvatarImage src={profile.pfpUrl} alt={profile.name} />
                    <AvatarFallback className={cn("text-[15px] text-white font-extrabold uppercase bg-gradient-to-br", getAvatarGradient(profile.name))}>
                      {profile.name?.slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                ) : null}
                <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                  <span className="font-semibold text-[14.5px] text-foreground truncate leading-tight">
                    {profile.name}
                  </span>
                  <span className="text-[13px] text-muted-foreground/75 truncate font-normal leading-normal">
                    @{profile.username}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 pl-2">
                <button
                  onClick={() => onSelectProfile?.(profile)}
                  className="size-8.5 rounded-full bg-secondary/80 hover:bg-muted text-muted-foreground hover:text-foreground transition-all active:scale-[0.93] flex items-center justify-center shrink-0"
                  title="View Contact Info"
                >
                  <User className="size-4" />
                </button>
                <button
                  onClick={() => onStartChat(profile)}
                  className="size-8.5 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-white transition-all active:scale-[0.93] flex items-center justify-center shrink-0"
                  title={`Message ${profile.name}`}
                >
                  <MessageSquare className="size-4" />
                </button>
              </div>
            </div>
          ))
        )}

        {/* Blocked Users Section */}
        {blockedUsers.length > 0 && (
          <div className="pt-4 mt-2 border-t border-border/20 space-y-2">
            <div className="flex items-center gap-1.5 px-2 text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">
              <Ban className="size-3 text-destructive/80" />
              <span>Blocked Users ({blockedUsers.length})</span>
            </div>
            
            <div className="space-y-1">
              {blockedUsers.map((profile) => {
                const isSavedContact = contacts.some((c) => c.id === profile.id);
                return (
                  <div
                    key={profile.id}
                    className="w-full flex items-center justify-between p-2.5 rounded-2xl bg-destructive/[0.015] border border-destructive/5 hover:bg-destructive/[0.03] transition-all text-left group select-none"
                  >
                    <div
                      onClick={() => onSelectProfile?.(profile)}
                      className="flex items-center gap-3.5 min-w-0 flex-1 cursor-pointer transition-opacity hover:opacity-90"
                    >
                      {profile.pfpUrl ? (
                        <Avatar className="size-11 border border-destructive/10 shadow-xs shrink-0 grayscale">
                          <AvatarImage src={profile.pfpUrl} alt={profile.name} />
                          <AvatarFallback className={cn("text-[15px] text-white font-extrabold uppercase bg-gradient-to-br", getAvatarGradient(profile.name))}>
                            {profile.name?.slice(0, 1).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      ) : null}
                      <div className="min-w-0 flex-1 flex flex-col gap-0.5 opacity-60 group-hover:opacity-80 transition-opacity">
                        <span className="font-semibold text-[14.5px] text-foreground truncate leading-tight flex items-center gap-1.5">
                          {profile.name}
                          <span className={cn(
                            "inline-flex items-center text-[8.5px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider shrink-0 border shadow-xs transition-all",
                            isSavedContact
                              ? "bg-amber-500/10 text-amber-600 border-amber-500/15 dark:text-amber-400 dark:border-amber-500/30"
                              : "bg-rose-500/10 text-rose-600 border-rose-500/15 dark:text-rose-400 dark:border-rose-500/30"
                          )}>
                            {isSavedContact ? (
                              <>
                                <Contact className="size-2.5 mr-1 shrink-0" />
                                Contact
                              </>
                            ) : (
                              <>
                                <UserX className="size-2.5 mr-1 shrink-0" />
                                Non-Contact
                              </>
                            )}
                          </span>
                        </span>
                        <span className="text-[13px] text-muted-foreground/75 truncate font-normal leading-normal">
                          @{profile.username}
                        </span>
                      </div>
                    </div>

                  <div className="flex items-center gap-2 shrink-0 pl-2">
                    <button
                      onClick={() => onSelectProfile?.(profile)}
                      className="size-8.5 rounded-full bg-secondary/80 hover:bg-muted text-muted-foreground hover:text-foreground transition-all active:scale-[0.93] flex items-center justify-center shrink-0"
                      title="View Contact Info"
                    >
                      <User className="size-4" />
                    </button>
                    <button
                      onClick={() => handleQuickUnblock(profile.id)}
                      className="size-8.5 rounded-full bg-destructive/10 hover:bg-destructive text-destructive hover:text-destructive-foreground transition-all active:scale-[0.93] flex items-center justify-center shrink-0"
                      title="Unblock User"
                    >
                      <UserCheck className="size-4" />
                    </button>
                  </div>
                </div>
              );
            })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
