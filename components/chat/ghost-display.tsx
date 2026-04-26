"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface GhostMessage {
  id: string;
  content: string;
  sender: "user" | "admin";
  timestamp: number;
  imageUrl?: string;
}

interface GhostDisplayProps {
  messages: GhostMessage[];
  isWaiting: boolean;
}

export function GhostDisplay({ messages, isWaiting }: GhostDisplayProps) {
  const [visibleMessages, setVisibleMessages] = useState<GhostMessage[]>([]);

  useEffect(() => {
    // Keep internal state of messages to manage their lifecycle
    setVisibleMessages(messages);
  }, [messages]);

  // Cleanup effect to remove messages from DOM after they've faded out
  // This keeps the DOM clean and prevents layout shifts from invisible elements
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setVisibleMessages((prev) => 
        prev.filter((m) => now - m.timestamp < 4000) // 4s limit (animation is 3.5s)
      );
    }, 500);

    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {/* Background blur overlay when messages are present */}
      {visibleMessages.length > 0 && (
        <div className="fixed inset-0 bg-background/5 backdrop-blur-[2px] z-[55] pointer-events-none transition-all duration-500 animate-in fade-in" />
      )}
      
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-full max-w-md px-4 flex flex-col items-center gap-3 z-[60] pointer-events-none">
      {visibleMessages.map((msg) => (
        <div
          key={msg.id}
          className={cn(
            "ghost-vanish ghost-appear py-2 px-4 rounded-2xl text-sm font-medium shadow-xl backdrop-blur-md border",
            msg.sender === "user" 
              ? "bg-purple-600/90 text-white border-purple-500/30 self-end rounded-br-none" 
              : "bg-zinc-900/90 text-zinc-100 border-zinc-800/30 self-start rounded-bl-none"
          )}
        >
          {msg.imageUrl && (
            <img 
              src={msg.imageUrl} 
              alt="attachment" 
              className="max-w-[200px] rounded-lg mb-2 border border-white/10 shadow-sm" 
            />
          )}
          {msg.content}
        </div>
      ))}

      {isWaiting && (
        <div className="self-start bg-zinc-900/90 backdrop-blur-md py-2 px-4 rounded-2xl rounded-bl-none border border-zinc-800/30 flex items-center gap-1 animate-ghost-appear shadow-xl">
          <div className="ghost-dot size-1.5 bg-zinc-400 rounded-full" />
          <div className="ghost-dot size-1.5 bg-zinc-400 rounded-full" />
          <div className="ghost-dot size-1.5 bg-zinc-400 rounded-full" />
        </div>
      )}
    </div>
    </>
  );
}
