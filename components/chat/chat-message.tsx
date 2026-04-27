"use client";

import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DownloadIcon, Reply, Play, Pause, Loader2 } from "lucide-react";
import { useRef, useState, useEffect, useCallback } from "react";

interface ReplyTo { id: string; content: string; sender: "user" | "ai"; }
interface Message {
  id: string; content: string; sender: "user" | "ai"; timestamp: Date;
  imageUrl?: string; audioUrl?: string; replyTo?: ReplyTo; reaction?: string | null;
}
interface ChatMessageProps {
  message: Message; isCovered?: boolean;
  onReply?: (m: Message) => void; onScrollToMessage?: (id: string) => void;
  onReaction?: (id: string, emoji: string | null) => void;
  onExpire?: (id: string) => void;
}

// ── Accurate audio player (RAF-based progress) ──
function AudioPlayer({ url, isUser, onEnded }: { url: string; isUser: boolean; onEnded?: () => void }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const rafRef = useRef<number>(0);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onReady = () => { setReady(true); setLoading(false); setDuration(el.duration || 0); };
    const onEnd = () => {
      setPlaying(false); setProgress(1); setCurrentTime(el.duration || 0);
      cancelAnimationFrame(rafRef.current);
      setTimeout(() => onEnded?.(), 800);
    };
    const onWaiting = () => setLoading(true);
    const onPlaying = () => setLoading(false);
    el.addEventListener("loadedmetadata", onReady);
    el.addEventListener("canplay", onReady);
    el.addEventListener("ended", onEnd);
    el.addEventListener("waiting", onWaiting);
    el.addEventListener("playing", onPlaying);
    return () => {
      el.removeEventListener("loadedmetadata", onReady);
      el.removeEventListener("canplay", onReady);
      el.removeEventListener("ended", onEnd);
      el.removeEventListener("waiting", onWaiting);
      el.removeEventListener("playing", onPlaying);
      cancelAnimationFrame(rafRef.current);
    };
  }, [onEnded]);

  const tick = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    setCurrentTime(el.currentTime);
    setProgress(el.duration ? el.currentTime / el.duration : 0);
    if (!el.paused && !el.ended) rafRef.current = requestAnimationFrame(tick);
  }, []);

  const toggle = () => {
    const el = audioRef.current;
    if (!el || !ready) return;
    if (playing) {
      el.pause(); setPlaying(false); cancelAnimationFrame(rafRef.current);
    } else {
      el.play(); setPlaying(true); rafRef.current = requestAnimationFrame(tick);
    }
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = audioRef.current;
    if (!el || !el.duration) return;
    const r = (e.clientX - e.currentTarget.getBoundingClientRect().left) / e.currentTarget.offsetWidth;
    el.currentTime = r * el.duration;
    setCurrentTime(el.currentTime);
    setProgress(r);
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  return (
    <div className={cn("flex items-center gap-2.5 min-w-[190px]", isUser ? "text-primary-foreground" : "text-foreground")}>
      <audio ref={audioRef} src={url} preload="metadata" crossOrigin="anonymous" />
      <button
        onClick={toggle}
        disabled={!ready}
        className={cn(
          "shrink-0 size-9 rounded-full flex items-center justify-center transition-all",
          isUser ? "bg-primary-foreground/20 hover:bg-primary-foreground/30" : "bg-primary/10 hover:bg-primary/20",
          !ready && "opacity-50 cursor-not-allowed"
        )}
      >
        {loading && !ready ? (
          <Loader2 className="size-4 animate-spin opacity-60" />
        ) : playing ? (
          <Pause className="size-3.5" fill="currentColor" />
        ) : (
          <Play className="size-3.5 translate-x-px" fill="currentColor" />
        )}
      </button>

      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <div
          className={cn("h-1.5 rounded-full cursor-pointer relative overflow-hidden",
            isUser ? "bg-primary-foreground/25" : "bg-muted-foreground/20")}
          onClick={seek}
        >
          <div
            className={cn("h-full rounded-full", isUser ? "bg-primary-foreground" : "bg-primary")}
            style={{ width: `${progress * 100}%`, transition: playing ? "none" : "width 0.2s ease" }}
          />
          {/* Thumb */}
          <div
            className={cn("absolute top-1/2 -translate-y-1/2 size-2.5 rounded-full shadow",
              isUser ? "bg-primary-foreground" : "bg-primary")}
            style={{ left: `calc(${progress * 100}% - 5px)` }}
          />
        </div>
        <span className={cn("text-[10px] tabular-nums", isUser ? "text-primary-foreground/60" : "text-muted-foreground/70")}>
          {ready ? `${fmt(currentTime)} / ${fmt(duration)}` : "Loading…"}
        </span>
      </div>

      {/* Waveform bars */}
      <div className="flex items-center gap-px shrink-0">
        {[3, 6, 9, 7, 11, 8, 5, 9, 6, 4].map((h, i) => (
          <div key={i} className={cn("w-0.5 rounded-full",
            isUser ? "bg-primary-foreground/50" : "bg-muted-foreground/30"
          )}
          style={{
            height: `${h * 1.8}px`,
            animation: playing ? `waveform-pulse ${0.35 + i * 0.06}s ease-in-out infinite alternate` : "none",
            opacity: playing ? 1 : 0.5,
          }} />
        ))}
      </div>
      <style>{`@keyframes waveform-pulse { from { transform: scaleY(0.5); } to { transform: scaleY(1.2); } }`}</style>
    </div>
  );
}

// ── Expiring photo (10s countdown, fullscreen viewer) ──
function ExpiringPhoto({ url, isUser, onExpire }: { url: string; isUser: boolean; onExpire: () => void }) {
  const [opened, setOpened] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [seconds, setSeconds] = useState(10);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!opened) return;
    const id = setInterval(() => {
      setSeconds(s => {
        if (s <= 1) {
          clearInterval(id);
          setFading(true);
          setFullscreen(false);
          setTimeout(onExpire, 500);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [opened, onExpire]);

  if (!opened) {
    return (
      <button
        onClick={() => { setOpened(true); setFullscreen(true); }}
        className={cn(
          "flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition-all",
          isUser ? "border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20"
                 : "border-border bg-muted/50 hover:bg-muted"
        )}
      >
        <span className="text-base">📷</span>
        <span className="font-medium">Photo — tap to view (10s)</span>
      </button>
    );
  }

  return (
    <>
      {fullscreen && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center"
          onClick={() => setFullscreen(false)}
        >
          <div className="relative max-w-[92vw] max-h-[90vh]">
            <img src={url} alt="photo" className={cn(
              "max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl transition-opacity duration-500",
              fading && "opacity-0"
            )} />
            {/* Countdown ring */}
            <div className={cn(
              "absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs font-mono px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-opacity duration-500",
              fading && "opacity-0"
            )}>
              <span className={cn("size-1.5 rounded-full", seconds <= 3 ? "bg-red-400 animate-pulse" : "bg-green-400")} />
              {seconds}s
            </div>
          </div>
        </div>
      )}

      {/* Thumbnail in bubble */}
      <div className={cn("relative transition-opacity duration-500 inline-block", fading && "opacity-0")}>
        <button onClick={() => setFullscreen(true)} className="block">
          <img src={url} alt="photo" className="max-w-full rounded-xl max-h-40 object-cover opacity-90" />
        </button>
        <div className={cn(
          "absolute bottom-1.5 right-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded-full",
          seconds <= 3 ? "bg-red-500/80 text-white" : "bg-black/55 text-white"
        )}>
          {seconds}s
        </div>
      </div>
    </>
  );
}

export function ChatMessage({ message, isCovered = false, onReply, onScrollToMessage, onReaction, onExpire }: ChatMessageProps) {
  const [showReplyHint, setShowReplyHint] = useState(false);
  const touchStartX = useRef(0);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const lastTapTime = useRef(0);
  const isUser = message.sender === "user";

  const handleTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchMove = (e: React.TouchEvent) => {
    const diff = e.touches[0].clientX - touchStartX.current;
    if (diff > 0) setSwipeOffset(Math.min(diff, 80));
  };
  const handleTouchEnd = () => {
    if (swipeOffset > 50 && onReply) onReply(message);
    setSwipeOffset(0);
    const now = Date.now();
    if (now - lastTapTime.current < 300 && onReaction)
      onReaction(message.id, message.reaction === "❤️" ? null : "❤️");
    lastTapTime.current = now;
  };

  return (
    <div
      className={cn("flex gap-3 relative group transition-all duration-200",
        isUser ? "justify-end" : "justify-start",
        isCovered && "blur-[6px] select-none pointer-events-none opacity-60"
      )}
      style={{ transform: `translateX(${swipeOffset}px)`, transition: swipeOffset === 0 ? "transform 0.2s ease-out" : "none" }}
      onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}
      onMouseEnter={() => setShowReplyHint(true)} onMouseLeave={() => setShowReplyHint(false)}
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
          <button onClick={() => onScrollToMessage?.(message.replyTo!.id)}
            className={cn("text-left text-xs px-3 py-1.5 rounded-lg border-l-2 transition-colors",
              isUser ? "bg-primary/20 border-primary-foreground/40 text-primary-foreground/70"
                     : "bg-muted border-primary/40 text-muted-foreground"
            )}>
            <span className="font-semibold block text-[11px]">{message.replyTo.sender === "user" ? "You" : "Hprime"}</span>
            <span className="line-clamp-1">{message.replyTo.content || "[Media]"}</span>
          </button>
        )}

        <div className={cn("rounded-2xl px-3.5 py-2.5 relative",
          isUser ? "bg-primary text-primary-foreground rounded-br-md" : "bg-secondary rounded-bl-md"
        )}>
          {/* Image — expiring */}
          {message.imageUrl && (
            <div className="mb-2">
              <ExpiringPhoto
                url={message.imageUrl}
                isUser={isUser}
                onExpire={() => onExpire?.(message.id)}
              />
            </div>
          )}

          {/* Audio — single play then vanish */}
          {message.audioUrl && (
            <div className={cn("py-0.5", message.content && "mb-2")}>
              <AudioPlayer
                url={message.audioUrl}
                isUser={isUser}
                onEnded={() => onExpire?.(message.id)}
              />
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
        <button onClick={() => onReply(message)}
          className={cn("self-center p-1.5 rounded-full hover:bg-accent transition-colors opacity-0 group-hover:opacity-100",
            isUser ? "order-first" : ""
          )}>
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
