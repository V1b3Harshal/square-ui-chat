"use client";

import { useState, useEffect } from "react";
import { Search, Compass, Plus, Loader2, MessageSquare } from "lucide-react";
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

interface DiscoverSidebarProps {
  sessionToken: string;
  shadowUserId?: string;
  onStartChat: (user: UserProfile) => Promise<void>;
  onSelectProfile?: (user: UserProfile) => void;
}

export function DiscoverSidebar({
  sessionToken,
  shadowUserId,
  onStartChat,
  onSelectProfile
}: DiscoverSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load discoverable users (defaults to listing users starting with 'a' or similar, or searches dynamically)
  useEffect(() => {
    const fetchUsers = async () => {
      setIsLoading(true);
      try {
        const query = searchQuery.trim() || "a"; // Seed with 'a' for instant dashboard discoveries
        const headers: Record<string, string> = {
          Authorization: `Bearer ${sessionToken}`,
        };
        if (shadowUserId) {
          headers["X-Shadow-As"] = shadowUserId;
        }

        const res = await fetch(`/api/contacts?search=${encodeURIComponent(query)}`, { headers });
        if (res.ok) {
          const data = await res.json();
          const mapped = data.map((u: any) => ({
            ...u,
            pfpUrl: u.pfp_url || u.pfpUrl
          }));
          setUsers(mapped);
        }
      } catch (err) {
        console.error("Discover load error:", err);
      } finally {
        setIsLoading(false);
      }
    };

    const delayDebounceFn = setTimeout(() => {
      fetchUsers();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, sessionToken, shadowUserId]);

  return (
    <div className="w-full h-full flex flex-col select-none">
      
      {/* Search Header */}
      <div className="p-4 border-b border-border/20 space-y-3">
        <div>
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <Compass className="size-4 text-primary" />
            Discover Directory
          </h3>
          <p className="text-[10px] text-muted-foreground mt-0.5 font-medium">
            Search handles or find people to connect with
          </p>
        </div>

        <div className="relative flex items-center">
          <Search className="absolute left-3 size-4 text-muted-foreground" />
          <Input 
            placeholder="Search by handle..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 h-[34px] bg-muted/40 placeholder:text-xs text-xs focus-visible:ring-1 focus-visible:ring-primary"
          />
        </div>
      </div>

      {/* Directory List Container */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="size-5 text-primary/70 animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-12 text-xs text-muted-foreground italic px-4">
            No users match your query. Try searching for a different handle.
          </div>
        ) : (
          users.map((profile) => (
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
                    @{profile.username} {profile.bio ? `• ${profile.bio}` : "• Hey there! I am using Hprime."}
                  </span>
                </div>
              </div>

              <div className="flex items-center shrink-0 pl-2">
                <button
                  onClick={() => onStartChat(profile)}
                  className="size-8.5 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-white transition-all active:scale-[0.93] flex items-center justify-center shrink-0"
                  title={`Chat with ${profile.name}`}
                >
                  <MessageSquare className="size-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
}
