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
  onStickerClick
}: ChatMessageProps) {
  const [showReactionMenu, setShowReactionMenu] = useState(false);
  const [showExtendedReactions, setShowExtendedReactions] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [quickEmojis, setQuickEmojis] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("ghost:quick_emojis");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch {}
      }
    }
    return QUICK_EMOJIS;
  });

  const handleSelectEmoji = (emoji: string) => {
    if (onReaction) {
      onReaction(message.id, message.reaction === emoji ? null : emoji);
    }
    const updated = [emoji, ...quickEmojis.filter(x => x !== emoji)].slice(0, 6);
    setQuickEmojis(updated);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("ghost:quick_emojis", JSON.stringify(updated));
      } catch {}
    }
  };
  const touchStartX = useRef(0);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const lastTapTime = useRef(0);
  const isUser = message.sender === "user";
  const isSingleEmo = message.content ? isSingleEmoji(message.content) : false;
  const [animFailed, setAnimFailed] = useState(false);
  const [stickerLoaded, setStickerLoaded] = useState(false);
  
  const emojiSegments = message.content ? getEmojiSegments(message.content) : [];
  const isDoubleEmo = emojiSegments.length === 2;
  const [mixFailed, setMixFailed] = useState(false);
  const [mixSwap, setMixSwap] = useState(false);
  const [interactAnim, setInteractAnim] = useState(false);
  const [playEmojiAnim, setPlayEmojiAnim] = useState(true);

  useEffect(() => {
    if (interactAnim) {
      const t = setTimeout(() => setInteractAnim(false), 800);
      return () => clearTimeout(t);
    }
  }, [interactAnim]);

  useEffect(() => {
    if (!playEmojiAnim) return;
    const t = setTimeout(() => {
      setPlayEmojiAnim(false);
    }, 2800);
    return () => clearTimeout(t);
  }, [playEmojiAnim]);

  useEffect(() => {
    if (!showReactionMenu) return;

    const handleGlobalClose = () => {
      setShowReactionMenu(false);
      setShowExtendedReactions(false);
    };

    window.addEventListener("scroll", handleGlobalClose, true);
    window.addEventListener("focusin", handleGlobalClose);

    return () => {
      window.removeEventListener("scroll", handleGlobalClose, true);
      window.removeEventListener("focusin", handleGlobalClose);
    };
  }, [showReactionMenu]);

  const handleTouchStart = (e: React.TouchEvent) => { 
    touchStartX.current = e.touches[0].clientX; 
  };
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
      className={cn("flex gap-3 relative group transition-all duration-250 select-text",
        isUser ? "justify-end" : "justify-start",
        isCovered && "blur-[6px] select-none pointer-events-none opacity-60"
      )}
      style={{ transform: `translateX(${swipeOffset}px)`, transition: swipeOffset === 0 ? "transform 0.2s ease-out" : "none" }}
      onTouchStart={handleTouchStart} 
      onTouchMove={handleTouchMove} 
      onTouchEnd={handleTouchEnd}
    >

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

        <div 
          onClick={(e) => {
            if (onReaction) {
              const target = e.target as HTMLElement;
              if (
                target.closest("button") || 
                target.closest("audio") || 
                target.closest("a")
              ) {
                return;
              }
              if (navigator.vibrate) navigator.vibrate(15);
              setShowReactionMenu(p => !p);
              setShowExtendedReactions(false);
            }
          }}
          className={cn("rounded-2xl px-3.5 pt-2 relative transition-all duration-200 cursor-pointer select-none",
            (message.reaction || message.aiReaction) ? "pb-6" : "pb-2",
            message.isSticker || isSingleEmo || (isDoubleEmo && !mixFailed)
              ? "bg-transparent p-0 shadow-none border-0" 
              : isUser 
                ? "bg-chat-sent-bg text-chat-sent-fg rounded-tr-none shadow-[0_1px_0.5px_rgba(0,0,0,0.13)] hover:brightness-[0.98] active:brightness-95" 
                : "bg-chat-received-bg text-chat-received-fg rounded-tl-none shadow-[0_1px_0.5px_rgba(0,0,0,0.13)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98] active:brightness-95"
          )}
        >
          {/* Sticker display */}
          {message.isSticker && message.imageUrl && (
            <div 
              onClick={() => onStickerClick?.(message.imageUrl!)}
              className="relative min-w-[90px] min-h-[90px] max-w-[120px] max-h-[120px] select-none cursor-pointer group/sticker flex items-center justify-center"
              title="Click to view pack"
            >
              {!stickerLoaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-muted/20 dark:bg-muted/10 rounded-2xl border border-border/20 shadow-inner animate-pulse size-full min-w-[90px] min-h-[90px]">
                  <span className="text-[10px] text-muted-foreground/60 font-bold tracking-widest uppercase animate-pulse select-none">
                    ⌛
                  </span>
                </div>
              )}
              {message.imageUrl.endsWith(".webm") || message.imageUrl.includes(".webm?") ? (
                <video 
                  src={message.imageUrl} 
                  autoPlay 
                  loop 
                  muted 
                  playsInline 
                  onLoadedData={() => setStickerLoaded(true)}
                  className={cn("w-full h-full object-contain animate-in fade-in duration-200", !stickerLoaded && "opacity-0 absolute")} 
                />
              ) : (
                <img 
                  src={message.imageUrl} 
                  alt="sticker" 
                  onLoad={() => setStickerLoaded(true)}
                  className={cn("w-full h-full object-contain animate-in fade-in duration-200", !stickerLoaded && "opacity-0 absolute")} 
                />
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

          {/* Premium Typing Dots Indicator */}
          {!message.content && !message.imageUrl && !message.audioUrl && (
            <div className="flex items-center gap-1.5 py-2 px-1.5 select-none text-muted-foreground/80 dark:text-muted-foreground/60">
              <div className="size-2 rounded-full bg-current animate-[pulse_1s_infinite_0ms]" />
              <div className="size-2 rounded-full bg-current animate-[pulse_1s_infinite_200ms]" />
              <div className="size-2 rounded-full bg-current animate-[pulse_1s_infinite_400ms]" />
            </div>
          )}

          {message.content && (
            isSingleEmo ? (() => {
              const codePoints = Array.from(message.content.trim()).map(char => char.codePointAt(0)?.toString(16));
              const cleanPoints = codePoints.filter(cp => cp && cp !== "fe0f" && cp !== "fe0e");
              const hexStr = cleanPoints.join("_");
              const animUrl = `https://fonts.gstatic.com/s/e/notoemoji/latest/${hexStr}/512.gif`;
              const staticUrl = `https://fonts.gstatic.com/s/e/notoemoji/latest/${hexStr}/512.png`;

              if (animFailed) {
                return (
                  <p
                    onClick={() => {
                      if (navigator.vibrate) navigator.vibrate(15);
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
                    src={playEmojiAnim ? animUrl : staticUrl}
                    alt={message.content}
                    onError={() => setAnimFailed(true)}
                    onClick={() => {
                      if (navigator.vibrate) navigator.vibrate(15);
                      setPlayEmojiAnim(true);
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
          {/* Capsule Pill Background below corner side for both partner reactions */}
          {(message.reaction || message.aiReaction) && (
            <div
              className={cn(
                "absolute bottom-[-10px] z-30 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-sm backdrop-blur-sm select-none animate-in zoom-in-75 duration-150 leading-none",
                isUser ? "right-3" : "left-3"
              )}
            >
              <div className="flex items-center gap-1 leading-none">
                {/* Admin/AI reaction goes first, rendered larger */}
                {message.aiReaction && (
                  <span className="text-[15px] leading-none" title="Admin reaction">
                    {message.aiReaction}
                  </span>
                )}
                {/* Your reaction goes second, rendered smaller */}
                {message.reaction && (
                  <span className="text-[10px] leading-none opacity-85 relative top-[1px]" title="Your reaction">
                    {message.reaction}
                  </span>
                )}
                {/* Count badge if both reacted with the exact same emoji */}
                {message.reaction && message.aiReaction && message.reaction === message.aiReaction && (
                  <span className="text-[8px] font-extrabold text-muted-foreground select-none ml-0.5">2</span>
                )}
              </div>
            </div>
          )}

          {/* Integrated One-Tap Reaction Popup aligned directly to the bubble */}
          {showReactionMenu && (
            <>
              <div 
                className="fixed inset-0 z-40 bg-transparent cursor-default" 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowReactionMenu(false);
                  setShowExtendedReactions(false);
                }} 
                onTouchStart={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowReactionMenu(false);
                  setShowExtendedReactions(false);
                }}
              />
              <div className={cn(
                "absolute bottom-full mb-2.5 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150 p-2 border border-border bg-popover/95 dark:bg-popover/98 backdrop-blur-md shadow-2xl rounded-2xl",
                showExtendedReactions ? "w-[240px]" : "w-[264px]",
                isUser ? "right-2" : "left-2"
              )}>
                {showExtendedReactions ? (
                  <div className="flex flex-col gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-between items-center px-1 pb-1 border-b border-border/60">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Reactions</span>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setShowExtendedReactions(false); }}
                        onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); setShowExtendedReactions(false); }}
                        className="text-[10px] text-primary hover:underline font-bold"
                      >
                        Back
                      </button>
                    </div>
                    <div className="grid grid-cols-6 gap-1 max-h-[160px] overflow-y-auto no-scrollbar">
                      {EXTENDED_EMOJIS.map(emoji => (
                        <button
                          key={emoji}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (navigator.vibrate) navigator.vibrate(20);
                            handleSelectEmoji(emoji);
                            setShowReactionMenu(false);
                            setShowExtendedReactions(false);
                          }}
                          onTouchStart={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (navigator.vibrate) navigator.vibrate(20);
                            handleSelectEmoji(emoji);
                            setShowReactionMenu(false);
                            setShowExtendedReactions(false);
                          }}
                          className="text-lg hover:scale-125 transition-transform p-1 select-none flex items-center justify-center rounded-lg hover:bg-accent active:bg-accent/80"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between px-1 py-0.5" onClick={(e) => e.stopPropagation()}>
                    {quickEmojis.map(emoji => (
                      <button
                        key={emoji}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (navigator.vibrate) navigator.vibrate(20);
                          handleSelectEmoji(emoji);
                          setShowReactionMenu(false);
                        }}
                        onTouchStart={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (navigator.vibrate) navigator.vibrate(20);
                          handleSelectEmoji(emoji);
                          setShowReactionMenu(false);
                        }}
                        className="text-xl hover:scale-125 transition-transform p-1 select-none active:scale-90"
                      >
                        {emoji}
                      </button>
                    ))}
                    <button
                      onClick={(e) => { e.stopPropagation(); setShowExtendedReactions(true); }}
                      onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); setShowExtendedReactions(true); }}
                      className="text-lg hover:scale-125 transition-transform p-1 select-none text-muted-foreground hover:text-foreground font-bold active:scale-90"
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
      </div>
    </div>
  );
}
