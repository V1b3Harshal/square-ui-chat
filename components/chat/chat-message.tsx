"use client";

import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DownloadIcon, Reply } from "lucide-react";
import { useRef, useState } from "react";

interface ReplyTo {
  id: string;
  content: string;
  sender: "user" | "ai";
}

interface Message {
  id: string;
  content: string;
  sender: "user" | "ai";
  timestamp: Date;
  imageUrl?: string;
  replyTo?: ReplyTo;
  reaction?: string | null;
}

interface ChatMessageProps {
  message: Message;
  isCovered?: boolean;
  onReply?: (message: Message) => void;
  onScrollToMessage?: (id: string) => void;
  onReaction?: (messageId: string, emoji: string | null) => void;
}

export function ChatMessage({ message, isCovered = false, onReply, onScrollToMessage, onReaction }: ChatMessageProps) {
  const [showReplyHint, setShowReplyHint] = useState(false);
  const touchStartX = useRef(0);
  const touchCurrentX = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const lastTapTime = useRef(0);

  // ── Swipe-to-reply & Double tap to react (mobile) ──
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchCurrentX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchCurrentX.current = e.touches[0].clientX;
    const diff = touchCurrentX.current - touchStartX.current;
    // Only allow right-swipe, cap at 80px
    if (diff > 0) {
      setSwipeOffset(Math.min(diff, 80));
    }
  };

  const handleTouchEnd = () => {
    if (swipeOffset > 50 && onReply) {
      onReply(message);
    }
    setSwipeOffset(0);

    // Double tap to react logic
    const now = Date.now();
    if (now - lastTapTime.current < 300) {
      if (onReaction) {
        // Toggle heart reaction
        onReaction(message.id, message.reaction === "❤️" ? null : "❤️");
      }
    }
    lastTapTime.current = now;
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex gap-3 relative group transition-all duration-200",
        message.sender === "user" ? "justify-end" : "justify-start",
        isCovered && "blur-[6px] select-none pointer-events-none opacity-60"
      )}
      style={{
        transform: `translateX(${swipeOffset}px)`,
        transition: swipeOffset === 0 ? 'transform 0.2s ease-out' : 'none',
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseEnter={() => setShowReplyHint(true)}
      onMouseLeave={() => setShowReplyHint(false)}
    >
      {/* Swipe reply icon (appears behind on swipe) */}
      {swipeOffset > 10 && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pl-2 opacity-60">
          <Reply className="size-5 text-muted-foreground" />
        </div>
      )}

      {message.sender === "ai" && (
        <div className="shrink-0 self-end">
          <div className="size-7 rounded-full bg-secondary flex items-center justify-center">
            <Logo className="size-5" />
          </div>
        </div>
      )}

      <div className="flex flex-col max-w-[75%] gap-1">
        {/* Reply-to snippet */}
        {message.replyTo && (
          <button
            onClick={() => onScrollToMessage?.(message.replyTo!.id)}
            className={cn(
              "text-left text-xs px-3 py-1.5 rounded-lg border-l-2 transition-colors",
              message.sender === "user"
                ? "bg-primary/20 border-primary-foreground/40 text-primary-foreground/70"
                : "bg-muted border-primary/40 text-muted-foreground"
            )}
          >
            <span className="font-semibold block text-[11px]">
              {message.replyTo.sender === "user" ? "You" : "Hprime AI"}
            </span>
            <span className="line-clamp-1">{message.replyTo.content || "[Image]"}</span>
          </button>
        )}

        {/* Main bubble */}
        <div
          className={cn(
            "rounded-2xl px-3.5 py-2.5 relative overflow-hidden",
            message.sender === "user"
              ? "bg-primary text-primary-foreground rounded-br-md"
              : "bg-secondary rounded-bl-md"
          )}
        >
          {message.imageUrl && (
            <div className="mb-2 relative group/img">
              <img
                src={message.imageUrl}
                alt="attachment"
                className="max-w-full rounded-lg max-h-52 object-contain bg-black/10"
              />
              <a
                href={message.imageUrl}
                download
                target="_blank"
                rel="noreferrer"
                className="absolute bottom-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full opacity-0 group-hover/img:opacity-100 transition-opacity"
              >
                <DownloadIcon className="size-3.5" />
              </a>
            </div>
          )}
          {message.content && (
            <p className="text-[14px] leading-relaxed whitespace-pre-wrap">{message.content}</p>
          )}
        </div>

        {/* Reaction bubble — outside bubble so it's not clipped */}
        {message.reaction && (
          <div className={cn(
            "flex mt-0.5",
            message.sender === "user" ? "justify-end pr-2" : "justify-start pl-2"
          )}>
            <span className="text-base bg-background border border-border/50 shadow-sm rounded-full px-1.5 py-0.5 leading-none select-none animate-in zoom-in-75 duration-150">
              {message.reaction}
            </span>
          </div>
        )}
      </div>

      {/* Desktop reply button (hover) */}
      {showReplyHint && onReply && !isCovered && (
        <button
          onClick={() => onReply(message)}
          className={cn(
            "self-center p-1.5 rounded-full hover:bg-accent transition-colors opacity-0 group-hover:opacity-100",
            message.sender === "user" ? "order-first" : ""
          )}
        >
          <Reply className="size-4 text-muted-foreground" />
        </button>
      )}

      {message.sender === "user" && (
        <div className="shrink-0 self-end">
          <Avatar className="size-7">
            <AvatarImage src="/ln.png" alt="User" />
            <AvatarFallback className="text-xs">U</AvatarFallback>
          </Avatar>
        </div>
      )}
    </div>
  );
}
