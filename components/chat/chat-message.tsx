"use client";

import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DownloadIcon, Reply, Play, Pause, Loader2, Smile } from "lucide-react";
import { useRef, useState, useEffect, useCallback } from "react";

interface ReplyTo { id: string; content: string; sender: "user" | "ai"; }
interface Message {
  id: string; content: string; sender: "user" | "ai"; timestamp: Date;
  imageUrl?: string; audioUrl?: string; replyTo?: ReplyTo; reaction?: string | null;
  aiReaction?: string | null;
  isSticker?: boolean; stickerEmoji?: string;
}
interface ChatMessageProps {
  message: Message; isCovered?: boolean;
  onReply?: (m: Message) => void; onScrollToMessage?: (id: string) => void;
  onReaction?: (id: string, emoji: string | null) => void;
  onExpire?: (id: string) => void;
  onStickerClick?: (imageUrl: string) => void;
  isSelected?: boolean;
  isSelectionMode?: boolean;
  onToggleSelect?: () => void;
  onLongPress?: () => void;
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
    <div className={cn("flex items-center gap-2.5 min-w-[190px]", isUser ? "text-chat-sent-fg" : "text-chat-received-fg")}>
      <audio ref={audioRef} src={url} preload="metadata" crossOrigin="anonymous" />
      <button
        onClick={toggle}
        disabled={!ready}
        className={cn(
          "shrink-0 size-9 rounded-full flex items-center justify-center transition-all",
          isUser ? "bg-chat-sent-fg/10 hover:bg-chat-sent-fg/20" : "bg-chat-received-fg/10 hover:bg-chat-received-fg/20",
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
            isUser ? "bg-chat-sent-fg/20" : "bg-chat-received-fg/20")}
          onClick={seek}
        >
          <div
            className={cn("h-full rounded-full", isUser ? "bg-chat-sent-fg" : "bg-chat-received-fg")}
            style={{ width: `${progress * 100}%`, transition: playing ? "none" : "width 0.2s ease" }}
          />
          {/* Thumb */}
          <div
            className={cn("absolute top-1/2 -translate-y-1/2 size-2.5 rounded-full shadow",
              isUser ? "bg-chat-sent-fg" : "bg-chat-received-fg")}
            style={{ left: `calc(${progress * 100}% - 5px)` }}
          />
        </div>
        <span className={cn("text-[10px] tabular-nums", isUser ? "text-chat-sent-fg/60" : "text-chat-received-fg/60")}>
          {ready ? `${fmt(currentTime)} / ${fmt(duration)}` : "Loading…"}
        </span>
      </div>

      {/* Waveform bars */}
      <div className="flex items-center gap-px shrink-0">
        {[3, 6, 9, 7, 11, 8, 5, 9, 6, 4].map((h, i) => (
          <div key={i} className={cn("w-0.5 rounded-full",
            isUser ? "bg-chat-sent-fg/40" : "bg-chat-received-fg/40"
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

function getEmojiSegments(text: string): string[] {
  if (!text) return [];
  const trimmed = text.trim();
  const emojiRegex = /^[\p{Emoji}\u200d\uFE0F\u20E3\uD83C\uDFFB-\uD83C\uDFFF]+$/u;
  if (!emojiRegex.test(trimmed)) return [];
  if (typeof Intl !== "undefined" && (Intl as any).Segmenter) {
    const segmenter = new (Intl as any).Segmenter("en", { granularity: "grapheme" });
    const segments = [...segmenter.segment(trimmed)];
    return segments.map(s => s.segment);
  }
  return Array.from(trimmed);
}

function getKitchenCode(emo: string): string {
  const codePoints = Array.from(emo).map(char => char.codePointAt(0)?.toString(16));
  return "u" + codePoints.filter(cp => cp && cp !== "fe0f" && cp !== "fe0e").join("_u");
}

function isSingleEmoji(text: string): boolean {
  if (!text) return false;
  const trimmed = text.trim();
  const emojiRegex = /^[\p{Emoji}\u200d\uFE0F\u20E3\uD83C\uDFFB-\uD83C\uDFFF]+$/u;
  if (!emojiRegex.test(trimmed)) return false;
  if (typeof Intl !== "undefined" && (Intl as any).Segmenter) {
    const segmenter = new (Intl as any).Segmenter("en", { granularity: "grapheme" });
    const segments = [...segmenter.segment(trimmed)];
    return segments.length === 1;
  }
  return trimmed.length <= 4;
}

const QUICK_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const EXTENDED_EMOJIS = [
  "👍", "❤️", "😂", "😮", "😢", "🙏",
  "🔥", "👏", "🎉", "🚀", "💯", "👀",
  "🤔", "💩", "⚠️", "✅", "❌", "🔔",
  "💡", "💻", "🎨", "📱", "🍕", "🍺",
  "💖", "✨", "🌟", "👑", "💥", "🌈",
  "💔", "😭", "😡", "😱", "😴", "😋"
];

export function ChatMessage({ 
  message, 
  isCovered = false, 
  onReply, 
  onScrollToMessage, 
  onReaction, 
  onExpire, 
  onStickerClick,
  isSelected = false,
  isSelectionMode = false,
  onToggleSelect,
  onLongPress
}: ChatMessageProps) {
  const [showReplyHint, setShowReplyHint] = useState(false);
  const [showReactionMenu, setShowReactionMenu] = useState(false);
  const [showExtendedReactions, setShowExtendedReactions] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const touchStartX = useRef(0);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const lastTapTime = useRef(0);
  const isUser = message.sender === "user";
  const isSingleEmo = message.content ? isSingleEmoji(message.content) : false;
  const [animFailed, setAnimFailed] = useState(false);
  
  const emojiSegments = message.content ? getEmojiSegments(message.content) : [];
  const isDoubleEmo = emojiSegments.length === 2;
  const [mixFailed, setMixFailed] = useState(false);
  const [mixSwap, setMixSwap] = useState(false);
  const [interactAnim, setInteractAnim] = useState(false);

  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startCoordinates = useRef({ x: 0, y: 0 });

  const startLongPress = (x: number, y: number) => {
    // Only allow selection on text messages (with actual content, not stickers/audio/images)
    if (message.isSticker || message.audioUrl || !message.content || message.imageUrl) return;
    startCoordinates.current = { x, y };
    longPressTimer.current = setTimeout(() => {
      if (onLongPress) {
        onLongPress();
        if (typeof window !== "undefined" && navigator.vibrate) {
          navigator.vibrate(50);
        }
      }
    }, 600);
  };

  const cancelLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const checkMoveDelta = (x: number, y: number) => {
    const dx = Math.abs(x - startCoordinates.current.x);
    const dy = Math.abs(y - startCoordinates.current.y);
    if (dx > 15 || dy > 15) {
      cancelLongPress();
    }
  };

  useEffect(() => {
    if (interactAnim) {
      const t = setTimeout(() => setInteractAnim(false), 800);
      return () => clearTimeout(t);
    }
  }, [interactAnim]);

  const handleTouchStart = (e: React.TouchEvent) => { 
    touchStartX.current = e.touches[0].clientX; 
    startLongPress(e.touches[0].clientX, e.touches[0].clientY);
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    const diff = e.touches[0].clientX - touchStartX.current;
    if (diff > 0 && !isSelectionMode) setSwipeOffset(Math.min(diff, 80));
    checkMoveDelta(e.touches[0].clientX, e.touches[0].clientY);
  };
  const handleTouchEnd = () => {
    cancelLongPress();
    if (isSelectionMode) {
      if (onToggleSelect) onToggleSelect();
      return;
    }
    if (swipeOffset > 50 && onReply) onReply(message);
    setSwipeOffset(0);
    const now = Date.now();
    if (now - lastTapTime.current < 300 && onReaction)
      onReaction(message.id, message.reaction === "❤️" ? null : "❤️");
    lastTapTime.current = now;
  };

  return (
    <div
      className={cn("flex gap-3 relative group transition-all duration-250",
        isSelectionMode ? "select-none cursor-pointer" : "select-text",
        isUser ? "justify-end" : "justify-start",
        isCovered && "blur-[6px] select-none pointer-events-none opacity-60"
      )}
      style={{ transform: `translateX(${swipeOffset}px)`, transition: swipeOffset === 0 ? "transform 0.2s ease-out" : "none" }}
      onTouchStart={handleTouchStart} 
      onTouchMove={handleTouchMove} 
      onTouchEnd={handleTouchEnd}
      onMouseDown={(e) => {
        if (!isSelectionMode) startLongPress(e.clientX, e.clientY);
      }}
      onMouseMove={(e) => {
        checkMoveDelta(e.clientX, e.clientY);
      }}
      onMouseUp={cancelLongPress}
      onClick={(e) => {
        // If the user selected text natively, do not trigger selection mode toggle
        const selection = typeof window !== "undefined" ? window.getSelection()?.toString() : "";
        if (selection && selection.length > 0) {
          return;
        }
        if (isSelectionMode) {
          e.preventDefault();
          e.stopPropagation();
          if (onToggleSelect) onToggleSelect();
        }
      }}
      onMouseEnter={() => {
        if (!isSelectionMode) setShowReplyHint(true);
      }} 
      onMouseLeave={() => {
        cancelLongPress();
        setShowReplyHint(false);
      }}
    >
      {/* Visual indicator of multi-selection on the side */}
      {isSelectionMode && (
        <div className={cn(
          "flex items-center justify-center transition-all duration-200 shrink-0",
          isUser ? "order-last ml-2" : "order-first mr-2"
        )}>
          <div className={cn(
            "size-5.5 rounded-full border-2 flex items-center justify-center transition-all duration-200",
            isSelected 
              ? "bg-primary border-primary text-primary-foreground scale-110 shadow-sm"
              : "border-muted-foreground/30 bg-background/50 hover:border-primary/50"
          )}>
            {isSelected && (
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="size-3.5"><path d="M20 6 9 17l-5-5"/></svg>
            )}
          </div>
        </div>
      )}

      {swipeOffset > 10 && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pl-2 opacity-60">
          <Reply className="size-5 text-muted-foreground" />
        </div>
      )}

      <div className="flex flex-col max-w-[85%] gap-1">
        {message.replyTo && (
          <button onClick={() => onScrollToMessage?.(message.replyTo!.id)}
            className={cn("text-left text-xs px-3 py-1.5 rounded-lg border-l-2 transition-colors",
              isUser ? "bg-chat-sent-fg/10 border-chat-sent-fg/30 text-chat-sent-fg/80"
                     : "bg-chat-received-fg/10 border-chat-received-fg/30 text-chat-received-fg/80"
            )}>
            <span className="font-semibold block text-[11px]">{message.replyTo.sender === "user" ? "You" : "Hprime"}</span>
            <span className="line-clamp-1">{message.replyTo.content || "[Media]"}</span>
          </button>
        )}

        <div className={cn("rounded-2xl px-3.5 pt-2 relative transition-all duration-200",
          (message.reaction || message.aiReaction) ? "pb-6" : "pb-2",
          message.isSticker || isSingleEmo || (isDoubleEmo && !mixFailed)
            ? "bg-transparent p-0 shadow-none border-0" 
            : isUser 
              ? isSelected
                ? "bg-primary/20 text-foreground ring-2 ring-primary/80 scale-[1.02] shadow-lg"
                : "bg-chat-sent-bg text-chat-sent-fg rounded-tr-none shadow-[0_1px_0.5px_rgba(0,0,0,0.13)]" 
              : isSelected
                ? "bg-primary/20 text-foreground ring-2 ring-primary/80 scale-[1.02] shadow-lg rounded-tl-none"
                : "bg-chat-received-bg text-chat-received-fg rounded-tl-none shadow-[0_1px_0.5px_rgba(0,0,0,0.13)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)]"
        )}>
          {/* Sticker display */}
          {message.isSticker && message.imageUrl && (
            <div 
              onClick={() => onStickerClick?.(message.imageUrl!)}
              className="relative max-w-[120px] max-h-[120px] select-none cursor-pointer group/sticker"
              title="Click to view pack"
            >
              {message.imageUrl.endsWith(".webm") || message.imageUrl.includes(".webm?") ? (
                <video src={message.imageUrl} autoPlay loop muted playsInline className="w-full h-full object-contain animate-in fade-in duration-200" />
              ) : (
                <img src={message.imageUrl} alt="sticker" className="w-full h-full object-contain animate-in fade-in duration-200" />
              )}
              {(message.reaction || message.aiReaction) && (
                <div className="absolute bottom-1 right-1 z-30 flex items-center gap-1 select-none animate-in zoom-in-75 duration-150">
                  {message.reaction && (
                    <span
                      className="flex items-center justify-center w-[22px] h-[22px] rounded-full bg-primary/15 dark:bg-primary/20 border border-primary/35 shadow-sm text-[11px] leading-none"
                      title="Your reaction"
                    >
                      {message.reaction}
                    </span>
                  )}
                  {message.aiReaction && (
                    <span
                      className="flex items-center justify-center w-[22px] h-[22px] rounded-full bg-muted dark:bg-[#2c3d4e] border border-border/70 dark:border-input/40 shadow-sm text-[11px] leading-none"
                      title="Hprime reaction"
                    >
                      {message.aiReaction}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Image — expiring */}
          {message.imageUrl && !message.isSticker && (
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
            isSingleEmo ? (() => {
              const codePoints = Array.from(message.content).map(char => char.codePointAt(0)?.toString(16));
              const cleanPoints = codePoints.filter(cp => cp && cp !== "fe0f" && cp !== "fe0e");
              const hexStr = cleanPoints.join("_");
              const animUrl = `https://fonts.gstatic.com/s/e/notoemoji/latest/${hexStr}/512.gif`;

              if (animFailed) {
                return (
                  <p
                    onClick={() => {
                      setInteractAnim(false);
                      setTimeout(() => setInteractAnim(true), 10);
                    }}
                    className={cn(
                      "text-[64px] leading-none select-none flex items-center justify-center py-2 cursor-pointer transition-transform origin-center duration-300",
                      interactAnim ? "animate-emoji-interact" : (message.content === "❤️" ? "animate-[pulse_1.2s_infinite]" : "animate-[bounce_2s_infinite]")
                    )}
                  >
                    {message.content}
                  </p>
                );
              }

              return (
                <div className="flex items-center justify-center py-1 select-none">
                  <img
                    src={animUrl}
                    alt={message.content}
                    onError={() => setAnimFailed(true)}
                    onClick={() => {
                      setInteractAnim(false);
                      setTimeout(() => setInteractAnim(true), 10);
                    }}
                    className={cn(
                      "size-20 object-contain cursor-pointer active:scale-95 transition-transform duration-300",
                      interactAnim && "animate-emoji-interact"
                    )}
                  />
                </div>
              );
            })() : isDoubleEmo && !mixFailed ? (() => {
              const c1 = getKitchenCode(emojiSegments[0]);
              const c2 = getKitchenCode(emojiSegments[1]);
              const kitchenUrl = mixSwap
                ? `https://www.gstatic.com/android/keyboard/emojikitchen/20230301/${c2}/${c2}_${c1}.png`
                : `https://www.gstatic.com/android/keyboard/emojikitchen/20230301/${c1}/${c1}_${c2}.png`;

              return (
                <div className="flex items-center justify-center py-1 select-none">
                  <img
                    src={kitchenUrl}
                    alt={message.content}
                    onError={() => {
                      if (!mixSwap) {
                        setMixSwap(true);
                      } else {
                        setMixFailed(true);
                      }
                    }}
                    className="size-28 object-contain hover:scale-110 active:scale-95 transition-transform duration-250 pointer-events-none"
                  />
                </div>
              );
            })() : (() => {
              const lines = message.content.split("\n");
              const shouldTruncate = message.content.length > 400 || lines.length > 6;
              const displayText = shouldTruncate && !expanded
                ? lines.length > 6
                  ? lines.slice(0, 5).join("\n") + "..."
                  : message.content.slice(0, 360) + "..."
                : message.content;
              return (
                <div className="flex flex-col gap-1">
                  <p className="text-[15px] leading-[1.45] font-normal whitespace-pre-wrap">{displayText}</p>
                  {shouldTruncate && (
                    <button
                      onClick={() => setExpanded(!expanded)}
                      className={cn("text-xs font-semibold hover:underline w-fit self-start mt-1 transition-colors",
                        isUser 
                          ? "text-chat-sent-fg/80 hover:text-chat-sent-fg" 
                          : "text-chat-received-fg/80 hover:text-chat-received-fg"
                      )}
                    >
                      {expanded ? "Read Less" : "Read More"}
                    </button>
                  )}
                </div>
              );
            })()
          )}
          {/* Raw Reaction Overlay Inside Message Box */}
          {!message.isSticker && (message.reaction || message.aiReaction) && (
            <div
              className={cn(
                "absolute bottom-[4px] z-30 flex items-center gap-1 select-none animate-in zoom-in-75 duration-150 leading-none",
                isUser ? "left-[10px]" : "right-[10px]"
              )}
            >
              {message.reaction && (
                <span
                  className="text-[13px] drop-shadow-[0_0.5px_0.5px_rgba(0,0,0,0.15)] filter"
                  title="Your reaction"
                >
                  {message.reaction}
                </span>
              )}
              {message.aiReaction && (
                <span
                  className="text-[11px] opacity-85 filter drop-shadow-[0_0.5px_0.5px_rgba(0,0,0,0.1)]"
                  title="Hprime reaction"
                >
                  {message.aiReaction}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {showReplyHint && !isCovered && (
        <div className={cn("flex items-center gap-1 self-center opacity-0 group-hover:opacity-100 transition-opacity",
          isUser ? "order-first" : ""
        )}>
          {!message.isSticker && !message.audioUrl && message.content && !message.imageUrl && onLongPress && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onLongPress();
              }}
              onMouseDown={(e) => e.preventDefault()}
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onLongPress();
              }}
              className="p-1.5 rounded-full hover:bg-accent transition-colors"
              title="Select Message"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-muted-foreground"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
            </button>
          )}
          {onReply && (
            <button
              onClick={() => onReply(message)}
              onMouseDown={(e) => e.preventDefault()}
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onReply(message);
              }}
              className="p-1.5 rounded-full hover:bg-accent transition-colors"
              title="Reply"
            >
              <Reply className="size-4 text-muted-foreground" />
            </button>
          )}
          {onReaction && (
            <div className="relative group/react">
              <button
                onClick={() => {
                  setShowReactionMenu(p => !p);
                  setShowExtendedReactions(false);
                }}
                onMouseDown={(e) => e.preventDefault()}
                onTouchStart={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowReactionMenu(p => !p);
                  setShowExtendedReactions(false);
                }}
                className="p-1.5 rounded-full hover:bg-accent transition-colors"
                title="React"
              >
                <Smile className="size-4 text-muted-foreground" />
              </button>
              
              {showReactionMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => { setShowReactionMenu(false); setShowExtendedReactions(false); }} />
                  <div className={cn(
                    "absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-popover border border-border shadow-lg z-50 animate-in fade-in slide-in-from-bottom-2 duration-150 p-2",
                    showExtendedReactions ? "w-[240px] rounded-2xl" : "w-auto rounded-full"
                  )}>
                    {showExtendedReactions ? (
                      <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-center px-1 border-b border-border pb-1">
                          <span className="text-[11px] font-semibold text-muted-foreground">Reactions</span>
                          <button 
                            onClick={() => setShowExtendedReactions(false)}
                            onMouseDown={(e) => e.preventDefault()}
                            onTouchStart={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setShowExtendedReactions(false);
                            }}
                            className="text-[10px] text-primary hover:underline font-medium"
                          >
                            Back
                          </button>
                        </div>
                        <div className="grid grid-cols-6 gap-1 max-h-[160px] overflow-y-auto no-scrollbar">
                          {EXTENDED_EMOJIS.map(emoji => (
                            <button
                              key={emoji}
                              onClick={() => {
                                onReaction(message.id, message.reaction === emoji ? null : emoji);
                                setShowReactionMenu(false);
                                setShowExtendedReactions(false);
                              }}
                              onMouseDown={(e) => e.preventDefault()}
                              onTouchStart={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                onReaction(message.id, message.reaction === emoji ? null : emoji);
                                setShowReactionMenu(false);
                                setShowExtendedReactions(false);
                              }}
                              className="text-lg hover:scale-125 transition-transform p-1 leading-none select-none flex items-center justify-center rounded hover:bg-accent"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 px-1 py-0.5">
                        {QUICK_EMOJIS.map(emoji => (
                          <button
                            key={emoji}
                            onClick={() => {
                              onReaction(message.id, message.reaction === emoji ? null : emoji);
                              setShowReactionMenu(false);
                            }}
                            onMouseDown={(e) => e.preventDefault()}
                            onTouchStart={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              onReaction(message.id, message.reaction === emoji ? null : emoji);
                              setShowReactionMenu(false);
                            }}
                            className="text-lg hover:scale-125 transition-transform px-1 leading-none select-none"
                          >
                            {emoji}
                          </button>
                        ))}
                        <button
                          onClick={() => setShowExtendedReactions(true)}
                          onMouseDown={(e) => e.preventDefault()}
                          onTouchStart={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setShowExtendedReactions(true);
                          }}
                          className="text-base hover:scale-125 transition-transform px-1.5 leading-none select-none text-muted-foreground hover:text-foreground font-bold"
                          title="More emojis"
                        >
                          ＋
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
