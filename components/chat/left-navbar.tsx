"use client";

import { MessageSquare, Compass, Settings, LogOut, Shield, Users } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

interface UserProfile {
  id: string;
  username: string;
  name: string;
  role: string;
  pfpUrl: string | null;
  bio: string | null;
}

interface LeftNavbarProps {
  currentUser: UserProfile;
  activeTab: "chats" | "contacts" | "discover" | "settings";
  setActiveTab: (tab: "chats" | "contacts" | "discover" | "settings") => void;
  onLogout: () => void;
  totalUnreadCount: number;
}

export function LeftNavbar({
  currentUser,
  activeTab,
  setActiveTab,
  onLogout,
  totalUnreadCount
}: LeftNavbarProps) {
  const navItems = [
    {
      id: "chats" as const,
      label: "Messages",
      icon: MessageSquare,
      badge: totalUnreadCount > 0 ? totalUnreadCount : undefined
    },
    {
      id: "contacts" as const,
      label: "Contacts",
      icon: Users
    },
    {
      id: "discover" as const,
      label: "Discover",
      icon: Compass
    },
    {
      id: "settings" as const,
      label: "Settings",
      icon: Settings
    }
  ];

  return (
    <div className="w-full h-full flex flex-col justify-between items-center xl:items-start p-4 select-none">
      
      {/* Top Branding Section */}
      <div className="w-full flex items-center gap-3 px-2 py-1 mb-6 justify-center xl:justify-start">
        <div className="size-8 flex items-center justify-center bg-primary/10 rounded-lg">
          <Logo className="size-5 text-primary" />
        </div>
        <span className="hidden xl:block font-bold text-sm text-foreground tracking-wider font-mono">
          HPRIME
        </span>
      </div>

      {/* Middle Navigation Actions */}
      <div className="flex-1 w-full space-y-2 flex flex-col justify-start">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "w-full flex items-center gap-4 p-3 rounded-xl transition-all duration-150 relative group justify-center xl:justify-start focus:outline-none",
                isActive 
                  ? "bg-primary/10 text-primary font-bold shadow-xs" 
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
              )}
            >
              <Icon className={cn("size-[22px]", isActive ? "stroke-[2.5px]" : "stroke-[2px]")} />
              
              {/* Responsive Text Label */}
              <span className="hidden xl:block text-xs font-semibold tracking-wide">
                {item.label}
              </span>

              {/* Unread Message Badge */}
              {item.badge !== undefined && (
                <span className="absolute xl:relative right-2 xl:right-auto xl:ml-auto flex h-4 min-w-4 items-center justify-center rounded-md bg-primary px-1 text-[9px] font-bold text-white leading-none">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Profile & Options */}
      <div className="w-full space-y-4 pt-4 border-t border-border/40 flex flex-col items-center xl:items-start">
        {/* Theme Toggle Button */}
        <div className="w-full flex justify-center xl:justify-start xl:px-2">
          <ThemeToggle />
        </div>

        {/* User Card */}
        <div className="w-full flex items-center gap-3 px-2 py-1 justify-center xl:justify-start">
          <Avatar className="size-9 border border-border/60 transition-transform duration-200 hover:scale-105">
            {currentUser.pfpUrl ? (
              <AvatarImage src={currentUser.pfpUrl} alt={currentUser.name} />
            ) : null}
            <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs uppercase">
              {currentUser.name?.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="hidden xl:flex flex-col text-left min-w-0">
            <span className="font-bold text-xs text-foreground truncate leading-none">
              {currentUser.name}
            </span>
            <span className="text-[10px] text-muted-foreground truncate mt-1">
              @{currentUser.username}
            </span>
          </div>
        </div>

        {/* Logout Action */}
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-4 p-3 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all justify-center xl:justify-start"
          title="Sign Out"
        >
          <LogOut className="size-[20px]" />
          <span className="hidden xl:block text-xs font-semibold">Log out</span>
        </button>
      </div>

    </div>
  );
}
