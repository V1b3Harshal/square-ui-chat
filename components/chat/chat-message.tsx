"use client";

import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DownloadIcon, Reply, Play, Pause } from "lucide-react";
import { useRef, useState, useEffect } from "react";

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
  audioUrl?: string;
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

// ── Inline audio player component ──
function AudioPlayer({ url, isUser }: { url: string; isUser: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onTime = () => setProgress(el.duration ? el.currentTime / el.duration : 0);
    const onLoaded = () => setDuration(el.duration || 0);
    const onEnded = () => { setPlaying(false); setProgress(0); };
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onLoaded);
    el.addEventListener("ended", onEnded);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onLoaded);
      el.removeEventListener("ended", onEnded);
    };
  }, []);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) { el.pause(); setPlaying(false); }
    else { el.play(); setPlaying(true); }
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = audioRef.current;
    if (!el || !el.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    el.currentTime = ratio * el.duration;
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  return (
    <div className={cn("flex items-center gap-2.5 min-w-[180px]", isUser ? "text-primary-foreground" : "text-foreground")}>
      <audio ref={audioRef} src={url} preload="metadata" />
      <button
        onClick={toggle}
        className={cn(
          "shrink-0 size-8 rounded-full flex items-center justify-center transition-all",
          isUser
            ? "bg-primary-foreground/20 hover:bg-primary-foreground/30"
            : "bg-primary/10 hover:bg-primary/20"
        )}
      >
        {playing
          ? <Pause className="size-3.5" fill="currentColor" />
          : <Play className="size-3.5 translate-x-px" fill="currentColor" />}
      </button>

      <div className="flex-1 flex flex-col gap-1">
        {/* Progress bar */}
        <div
          className={cn(
            "h-1 rounded-full cursor-pointer relative",
            isUser ? "bg-primary-foreground/25" : "bg-muted-foreground/20"
          )}
          onClick={seek}
        >
          <div
            className={cn("h-full rounded-full transition-all", isUser ? "bg-primary-foreground" : "bg-primary")}
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        {/* Duration */}
        <span className={cn("text-[10px] tabular-nums", isUser ? "text-primary-foreground/60" : "text-muted-foreground/70")}>
          {duration > 0 ? fmt(duration) : "0:00"}
        </span>
      </div>

      {/* Waveform bars (decorative) */}
      <div className="flex items-center gap-px shrink-0">
        {[3, 5, 8, 6, 9, 5, 4, 7, 5, 3].map((h, i) => (
          <div
            key={i}
            className={cn(
              "w-0.5 rounded-full transition-all duration-300",
              playing ? (isUser ? "bg-primary-foreground" : "bg-primary") : (isUser ? "bg-primary-foreground/40" : "bg-muted-foreground/30")
            )}
            style={{
              height: `${h * 1.8}px`,
              animation: playing ? `pulse ${0.4 + i * 0.07}s ease-in-out infinite alternate` : "none",
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function ChatMessage({ message, isCovered = false, onReply, onScrollToMessage, onReaction }: ChatMessageProps) {
  const [showReplyHint, setShowReplyHint] = useState(false);
  const touchStartX = useRef(0);
  const touchCurrentX = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const lastTapTime = useRef(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchCurrentX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchCurrentX.current = e.touches[0].clientX;
    const diff = touchCurrentX.current - touchStartX.current;
    if (diff > 0) setSwipeOffset(Math.min(diff, 80));
  };

  const handleTouchEnd = () => {
    if (swipeOffset > 50 && onReply) onReply(message);
    setSwipeOffset(0);
    const now = Date.now();
    if (now - lastTapTime.current < 300 && onReaction) {
      onReaction(message.id, message.reaction === "❤️" ? null : "❤️");
    }
    lastTapTime.current = now;
  };

  const isUser = message.sender === "user";

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex gap-3 relative group transition-all duration-200",
        isUser ? "justify-end" : "justify-start",
        isCovered && "blur-[6px] select-none pointer-events-none opacity-60"
      )}
      style={{
        transform: `translateX(${swipeOffset}px)`,
        transition: swipeOffset === 0 ? "transform 0.2s ease-out" : "none",
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseEnter={() => setShowReplyHint(true)}
      onMouseLeave={() => setShowReplyHint(false)}
    >
      {swipeOffset > 10 && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pl-2 opacity-60">
          <Reply className="size-5 text-muted-foreground" />
        </div>
      )}

      {!isUser && (
        <div className="shrink-0 self-end">
          <div className="size-7 rounded-full bg-secondary flex items-center justify-center">
            <Logo className="size-5" />
          </div>
        </div>
      )}

      <div className="flex flex-col max-w-[75%] gap-1">
        {message.replyTo && (
          <button
            onClick={() => onScrollToMessage?.(message.replyTo!.id)}
            className={cn(
              "text-left text-xs px-3 py-1.5 rounded-lg border-l-2 transition-colors",
              isUser
                ? "bg-primary/20 border-primary-foreground/40 text-primary-foreground/70"
                : "bg-muted border-primary/40 text-muted-foreground"
            )}
          >
            <span className="font-semibold block text-[11px]">
              {message.replyTo.sender === "user" ? "You" : "Hprime AI"}
            </span>
            <span className="line-clamp-1">{message.replyTo.content || "[Voice]"}</span>
          </button>
        )}

        <div
          className={cn(
            "rounded-2xl px-3.5 py-2.5 relative overflow-hidden",
            isUser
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

          {/* Voice message player */}
          {message.audioUrl && (
            <div className={cn("py-0.5", message.content && "mb-2")}>
              <AudioPlayer url={message.audioUrl} isUser={isUser} />
            </div>
          )}

          {message.content && (
            <p className="text-[14px] leading-relaxed whitespace-pre-wrap">{message.content}</p>
          )}
        </div>

        {message.reaction && (
          <div className={cn("flex mt-0.5", isUser ? "justify-end pr-2" : "justify-start pl-2")}>
            <span className="text-base bg-background border border-border/50 shadow-sm rounded-full px-1.5 py-0.5 leading-none select-none animate-in zoom-in-75 duration-150">
              {message.reaction}
            </span>
          </div>
        )}
      </div>

      {showReplyHint && onReply && !isCovered && (
        <button
          onClick={() => onReply(message)}
          className={cn(
            "self-center p-1.5 rounded-full hover:bg-accent transition-colors opacity-0 group-hover:opacity-100",
            isUser ? "order-first" : ""
          )}
        >
          <Reply className="size-4 text-muted-foreground" />
        </button>
      )}

      {isUser && (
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
