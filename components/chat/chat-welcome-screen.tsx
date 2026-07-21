import { Logo } from "@/components/ui/logo";
import { MessageSquare, Shield, Compass } from "lucide-react";

interface ChatWelcomeScreenProps {
  username?: string;
}

export function ChatWelcomeScreen({ username = "User" }: ChatWelcomeScreenProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-4 md:px-8 relative bg-transparent select-none">
      <div className="w-full max-w-[480px] text-center space-y-8 -mt-8 animate-in fade-in duration-300">
        
        {/* Animated pulsing logo */}
        <div className="flex justify-center">
          <div className="flex items-center justify-center p-5 rounded-full bg-primary/5 border border-primary/10 shadow-[0_0_50px_rgba(var(--primary),0.05)]">
            <Logo className="size-16 text-primary animate-pulse" />
          </div>
        </div>

        {/* Welcome Messages */}
        <div className="space-y-3">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Welcome to Hprime Messenger
          </h1>
          <p className="text-xs text-muted-foreground leading-relaxed max-w-sm mx-auto">
            A secure, private messaging space. Search for users by their handles, exchange voice notes, files, or initiate end-to-end encrypted video calls.
          </p>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-2 gap-4 text-left max-w-sm mx-auto pt-2">
          <div className="p-3.5 rounded-xl border border-border bg-card shadow-sm space-y-1.5">
            <Shield className="size-4.5 text-primary" />
            <h3 className="text-xs font-bold text-foreground">Passphrase Security</h3>
            <p className="text-[10px] text-muted-foreground leading-relaxed">No emails or passwords. Your account is secured via your private 3-word phrase.</p>
          </div>
          
          <div className="p-3.5 rounded-xl border border-border bg-card shadow-sm space-y-1.5">
            <Compass className="size-4.5 text-primary" />
            <h3 className="text-xs font-bold text-foreground">Explore Chats</h3>
            <p className="text-[10px] text-muted-foreground leading-relaxed">Search by name or username to add contacts and start conversations instantly.</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 justify-center text-[10px] text-muted-foreground/80 font-semibold uppercase tracking-wider bg-primary/5 border border-primary/15 max-w-xs mx-auto py-1 px-3 rounded-full">
          <MessageSquare className="size-3.5" /> Select a chat to start messaging
        </div>

      </div>
    </div>
  );
}
