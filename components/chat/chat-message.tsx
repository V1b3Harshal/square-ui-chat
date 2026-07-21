"use client";

import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DownloadIcon, Reply, Play, Pause, Loader2, Smile, Trash2, Check, CheckCheck, Pencil, Copy, Share2, Pin, Clock, Maximize2, X, Lock, EyeOff, Forward } from "lucide-react";
import { useRef, useState, useEffect, useCallback } from "react";

interface ReplyTo { id: string; content: string; sender: "user" | "ai"; senderName?: string; }
interface Message {
  payload?: any;
  id: string; content: string; sender: "user" | "ai"; timestamp: Date;
  imageUrl?: string; audioUrl?: string; videoUrl?: string; fileUrl?: string; type?: string; viewOnce?: boolean; isOpened?: boolean; isDeleted?: boolean; isAdminVisibleDeleted?: boolean; isAdminVisibleExpired?: boolean; replyTo?: ReplyTo; reaction?: string | null;
  aiReaction?: string | null;
  isSticker?: boolean; stickerEmoji?: string;
  isRead?: boolean;
  isEdited?: boolean;
  uploadProgress?: number;
}
interface ChatMessageProps {
  message: Message; isCovered?: boolean;
  isGroupLast?: boolean;
  isGroupFirst?: boolean;
  partnerInitial?: string;
  partnerName?: string;
  onReply?: (m: Message) => void; onScrollToMessage?: (id: string) => void;
  onReaction?: (id: string, emoji: string | null) => void;
  onExpire?: (id: string) => void;
  onStickerClick?: (imageUrl: string) => void;
  onDeleteMessage?: (id: string) => void;
  onCancelUpload?: (id: string) => void;
  onViewMedia?: (id: string) => void;
  onViewProfile?: (user: any) => void;
  onPinMessage?: (m: Message) => void;
  onEditInitiated?: (m: Message) => void;
  onForwardInitiated?: (m: Message) => void;
  onSelectInitiated?: (m: Message) => void;
  isMultiSelectMode?: boolean;
  isSelected?: boolean;
  isReplyingTarget?: boolean;
  isFlashed?: boolean;
  onToggleSelect?: (id: string) => void;
  sessionToken?: string | null;
  allMessages?: Message[];
}

// ── Accurate audio player (RAF-based progress) ──
function AudioPlayer({ url, isUser, onEnded, disableSeeking = false }: { url: string; isUser: boolean; onEnded?: () => void; disableSeeking?: boolean }) {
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

    if (el.readyState >= 1) {
      onReady();
    }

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
  }, [url, onEnded]);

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
    if (disableSeeking) return;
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
      <audio ref={audioRef} src={url} preload="metadata" />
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
          className={cn("h-1.5 rounded-full relative overflow-hidden",
            disableSeeking ? "cursor-default" : "cursor-pointer",
            isUser ? "bg-chat-sent-fg/20" : "bg-chat-received-fg/20")}
          onClick={seek}
        >
          <div
            className={cn("h-full rounded-full", isUser ? "bg-chat-sent-fg" : "bg-chat-received-fg")}
            style={{ width: `${progress * 100}%`, transition: playing ? "none" : "width 0.2s ease" }}
          />
          {/* Thumb */}
          {!disableSeeking && (
            <div
              className={cn("absolute top-1/2 -translate-y-1/2 size-2.5 rounded-full shadow",
                isUser ? "bg-chat-sent-fg" : "bg-chat-received-fg")}
              style={{ left: `calc(${progress * 100}% - 5px)` }}
            />
          )}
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

const getExpiredLabel = (type: string | undefined) => {
  if (type === "voice" || type === "audio") return "Voice note opened";
  if (type === "video_note") return "Video opened";
  return "Photo opened";
};

// ── Disappearing Media (View Once, 10s countdown, secure full-screen viewer) ──
function DisappearingMedia({
  message,
  isUser,
  sessionToken,
  onCancelUpload
}: {
  message: any;
  isUser: boolean;
  sessionToken?: string | null;
  onCancelUpload?: (id: string) => void;
}) {
  const [isOpened, setIsOpened] = useState(message.isOpened || false);
  const [fullscreen, setFullscreen] = useState(false);
  
  // Retrieve expiresIn timer duration from message payload
  const payloadObj = message.payload 
    ? (typeof message.payload === "string" ? JSON.parse(message.payload) : message.payload)
    : null;
  const isVideoOrAudio = message.type === "voice" || message.type === "audio" || message.type === "video_note" || (message.imageUrl?.includes(".webm") || message.imageUrl?.includes(".mp4") || message.fileUrl?.includes(".mp4") || message.fileUrl?.includes(".webm"));
  const timerDuration = isVideoOrAudio ? 0 : (payloadObj?.expiresIn || 15);

  const [seconds, setSeconds] = useState(timerDuration);
  const [fading, setFading] = useState(false);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setIsOpened(message.isOpened || false);
  }, [message.isOpened]);

  const handleOpenMedia = async () => {
    if (isOpened && !message.isAdminVisibleExpired) return;
    setIsLoading(true);

    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`,
      };
      const res = await fetch(`/api/chat/messages/view-once?messageId=${message.id}`, { headers });
      if (!res.ok) throw new Error("Failed to load view-once media");
      const data = await res.json();
      
      setMediaUrl(data.file_url);
      setFullscreen(true);
      setSeconds(timerDuration);
      setFading(false);
      setIsLoading(false);

      if (!message.isAdminVisibleExpired && timerDuration > 0) {
        countdownIntervalRef.current = setInterval(() => {
          setSeconds((s: number) => {
            if (s <= 1) {
              handleCloseMedia();
              return 0;
            }
            return s - 1;
          });
        }, 1000);
      }
    } catch (err) {
      console.error(err);
      setIsLoading(false);
      alert("Failed to load secure media link.");
    }
  };

  const handleCloseMedia = async () => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    setFading(true);
    setTimeout(async () => {
      setFullscreen(false);
      setMediaUrl(null);
      
      if (!message.isAdminVisibleExpired && !isOpened) {
        setIsOpened(true);
        try {
          const headers: Record<string, string> = {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionToken}`,
          };
          await fetch(`/api/chat/messages/view-once`, {
            method: "POST",
            headers,
            body: JSON.stringify({ messageId: message.id })
          });
        } catch (err) {
          console.error("Failed to mark view-once as opened:", err);
        }
      }
    }, 400);
  };

  const preventInspect = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  if (isOpened && !message.isAdminVisibleExpired) {
    return (
      <div className="flex items-center gap-2.5 py-2.5 px-4 bg-zinc-100 dark:bg-black/30 border border-black/5 dark:border-white/10 text-muted-foreground dark:text-zinc-300 select-none text-[12.5px] font-semibold tracking-tight rounded-[16px] shadow-inner">
        <Check className="size-4 text-emerald-500 shrink-0" />
        <span>{getExpiredLabel(message.type)}</span>
      </div>
    );
  }

  if (message.isAdminVisibleExpired) {
    return (
      <>
        <button
          onClick={handleOpenMedia}
          disabled={isLoading}
          className="flex items-center gap-2 py-2 px-3.5 bg-zinc-900 hover:bg-zinc-800 rounded-lg border border-zinc-800 text-amber-500 transition-colors text-[13px] font-semibold font-mono shadow-sm active:scale-95"
        >
          <Clock className="size-4 animate-pulse" />
          <span>{isLoading ? "Loading..." : "⏱ Expired (Admin Audit View)"}</span>
        </button>

        {fullscreen && mediaUrl && (
          <div
            className="fixed inset-0 z-[200] bg-black/98 flex flex-col items-center justify-center select-none"
            onClick={handleCloseMedia}
            onContextMenu={preventInspect}
          >
            <div className="relative max-w-[92vw] max-h-[85vh] flex items-center justify-center">
              <img
                src={mediaUrl}
                alt="admin view once"
                draggable={false}
                className="max-w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl border border-zinc-800"
              />
              <div className="absolute top-4 left-4 bg-zinc-900/80 text-amber-500 font-mono text-[11px] px-3 py-1.5 rounded-full border border-zinc-850 shadow-md">
                👑 Admin Shadow View (No Timer)
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  const isPending = message.id.startsWith("temp-");
  if (isPending) {
    return (
      <div className={cn(
        "flex items-center gap-2.5 px-4 py-3 rounded-2xl border border-dashed text-[13.5px] shadow-sm relative overflow-hidden",
        isUser
          ? "border-primary-foreground/30 bg-[#2481cc]/10 text-foreground"
          : "border-border bg-black/[0.02] dark:bg-white/[0.02] text-foreground"
      )}>
        <span className="text-base select-none animate-pulse">⏱️</span>
        <span className="font-bold tracking-tight mr-6">
          Uploading... ({message.uploadProgress || 0}%)
        </span>
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onCancelUpload?.(message.id);
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 size-7 rounded-full bg-black/10 hover:bg-black/20 text-current flex items-center justify-center text-[12px] font-bold cursor-pointer"
        >
          ✕
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={handleOpenMedia}
        disabled={isLoading}
        className={cn(
          "w-full max-w-[260px] flex items-center gap-3.5 p-3 rounded-[20px] transition-all duration-300 shadow-md active:scale-97 border text-left cursor-pointer select-none group",
          isUser
            ? "bg-gradient-to-br from-white/12 to-white/5 border-white/20 text-white hover:brightness-110"
            : "bg-gradient-to-br from-zinc-50 to-zinc-100/90 dark:from-muted/40 dark:to-background border-black/[0.08] dark:border-border/30 text-foreground hover:brightness-98 dark:hover:brightness-105"
        )}
      >
        <div className={cn(
          "size-10 rounded-lg flex items-center justify-center shrink-0 shadow-xs transition-transform duration-300 group-hover:scale-105",
          isUser ? "bg-white/15 text-white" : "bg-sky-500/10 text-sky-500 dark:bg-sky-400/10 dark:text-sky-400"
        )}>
          {isLoading ? (
            <Loader2 className="size-4.5 animate-spin" />
          ) : (
            <Lock className="size-4.5" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-[12.5px] tracking-tight leading-normal">
            {isLoading ? "Decrypting secure media..." : message.type === "voice" ? "Disappearing Voice" : message.type === "video_note" ? "Disappearing Video" : "Disappearing Photo"}
          </p>
          <p className="text-[10px] opacity-75 mt-0.5 font-semibold">
            {timerDuration === 10 ? "10s Timer • Tap to open" : timerDuration === 5 ? "5s Timer • Tap to open" : "One-time View • Tap to open"}
          </p>
        </div>
      </button>

      {fullscreen && mediaUrl && (
        <div
          className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center select-none animate-in fade-in duration-300"
          onClick={handleCloseMedia}
          onContextMenu={preventInspect}
        >
          {/* Top Pill Warning Badge */}
          <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-white/10 dark:bg-black/40 border border-white/10 text-white font-mono text-[11.5px] font-bold px-4 py-2 rounded-full flex items-center gap-2 tracking-wide uppercase shadow-md select-none backdrop-blur-md">
            <EyeOff className="size-3.5 text-rose-400" />
            <span>Secure View Once Media • Do Not Screenshot</span>
          </div>

          {/* Telegram-style Circular Countdown Ring */}
          {timerDuration ? (
            <div className="absolute top-6 right-6 z-50 flex items-center justify-center size-14 rounded-full bg-black/60 border border-white/10 backdrop-blur-md shadow-xl transition-all duration-300 scale-100 animate-in zoom-in-90">
              <svg className="size-11 transform -rotate-90">
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  className="stroke-white/10"
                  strokeWidth="3.5"
                  fill="transparent"
                />
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  className="stroke-rose-500 transition-all duration-1000 ease-linear"
                  strokeWidth="3.5"
                  fill="transparent"
                  strokeDasharray={113}
                  strokeDashoffset={113 - (seconds / timerDuration) * 113}
                />
              </svg>
              <span className="absolute text-sm font-extrabold font-mono text-white tracking-tighter">{seconds}</span>
            </div>
          ) : (
            <div className="absolute top-6 right-6 z-50 flex items-center justify-center size-14 rounded-full bg-black/60 border border-white/10 backdrop-blur-md shadow-xl">
              <Clock className="size-5 text-white animate-pulse" />
            </div>
          )}

          {/* Watermark overlay to deter screenshots */}
          <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-[0.03] text-white font-mono font-bold text-[14px] select-none uppercase tracking-widest p-10">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-center rotate-[-25deg]">
                Disappearing Media
              </div>
            ))}
          </div>

          {/* Center media viewer */}
          <div className="relative max-w-[92vw] max-h-[70vh] flex flex-col items-center justify-center rounded-[28px] overflow-hidden border border-border/10 bg-background/40 shadow-2xl scale-100 animate-in zoom-in-95 duration-300" onClick={(e) => e.stopPropagation()}>
            {mediaUrl.includes(".webm") || mediaUrl.includes(".mp4") || message.type === "video_note" ? (
              <div className="relative">
                <video
                  src={mediaUrl}
                  autoPlay
                  playsInline
                  onEnded={handleCloseMedia}
                  className={cn(
                    "max-w-full max-h-[68vh] object-contain rounded-2xl shadow-inner transition-opacity duration-300",
                    fading && "opacity-0"
                  )}
                />
                {/* Anti-download transparent overlay */}
                <div 
                  className="absolute inset-0 bg-transparent z-10 cursor-default" 
                  onContextMenu={preventInspect} 
                  onDragStart={(e) => e.preventDefault()} 
                />
              </div>
            ) : message.type === "voice" || message.type === "audio" || mediaUrl.includes(".ogg") || mediaUrl.includes(".webm") && message.type === "voice" ? (
              <div className="bg-background/95 p-8 rounded-3xl border border-border/30 shadow-2xl flex items-center justify-center min-w-[300px] relative">
                <AudioPlayer url={mediaUrl} isUser={false} onEnded={handleCloseMedia} disableSeeking={true} />
                {/* Anti-download transparent overlay */}
                <div 
                  className="absolute inset-0 bg-transparent z-10 cursor-default" 
                  onContextMenu={preventInspect} 
                  onDragStart={(e) => e.preventDefault()} 
                />
              </div>
            ) : (
              <div className="relative">
                <img
                  src={mediaUrl}
                  alt="view once secure"
                  draggable={false}
                  className={cn(
                    "max-w-full max-h-[68vh] object-contain rounded-2xl shadow-inner transition-opacity duration-300",
                    fading && "opacity-0"
                  )}
                  onContextMenu={preventInspect}
                />
                {/* Anti-download transparent overlay */}
                <div 
                  className="absolute inset-0 bg-transparent z-10 cursor-default" 
                  onContextMenu={preventInspect} 
                  onDragStart={(e) => e.preventDefault()} 
                />
              </div>
            )}
          </div>

          {/* Close button at bottom */}
          <button
            onClick={handleCloseMedia}
            className="absolute bottom-8 bg-white/10 hover:bg-white/20 active:scale-95 text-white font-bold text-xs tracking-wider uppercase px-6 py-3 rounded-2xl border border-white/15 transition-all shadow-md backdrop-blur-md cursor-pointer"
          >
            Close Media
          </button>
        </div>
      )}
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


const QUICK_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const EXTENDED_EMOJIS = [
  "👍", "❤️", "😂", "😮", "😢", "🙏",
  "🔥", "👏", "🎉", "🚀", "💯", "👀",
  "🤔", "💩", "⚠️", "✅", "❌", "🔔",
  "💡", "💻", "🎨", "📱", "🍕", "🍺",
  "💖", "✨", "🌟", "👑", "💥", "🌈",
  "💔", "😭", "😡", "😱", "😴", "😋"
];

const renderUploadProgressOverlay = (progress: number | undefined, onCancel: (() => void) | undefined) => {
  const percent = progress ?? 0;
  return (
    <div className="absolute inset-0 z-[35] flex items-center justify-center bg-black/40 backdrop-blur-xs transition-opacity duration-300">
      <div className="relative flex items-center justify-center size-14">
        {/* Progress Circle SVG */}
        <svg className="absolute inset-0 size-full -rotate-90">
          <circle
            cx="28"
            cy="28"
            r="22"
            className="stroke-white/20 fill-none"
            strokeWidth="3"
          />
          <circle
            cx="28"
            cy="28"
            r="22"
            className="stroke-white transition-all duration-300 fill-none"
            strokeWidth="3"
            strokeDasharray={138}
            strokeDashoffset={138 - (138 * percent) / 100}
            strokeLinecap="round"
          />
        </svg>
        {/* Cancel Button in center */}
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onCancel?.();
          }}
          className="size-7 rounded-full bg-black/30 hover:bg-black/60 text-white flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-md border border-white/10 cursor-pointer"
          title="Cancel upload"
        >
          <span className="text-[12px] leading-none font-bold">✕</span>
        </button>
        {/* Progress Text below */}
        <span className="absolute -bottom-6 text-[9px] font-bold font-mono text-white bg-black/60 px-1.5 py-0.5 rounded-full select-none">
          {percent}%
        </span>
      </div>
    </div>
  );
};

export function ChatMessage({ 
  message, 
  isCovered = false, 
  isGroupLast = true,
  isGroupFirst = true,
  partnerInitial = "P",
  partnerName = "Partner", 
  onReply, 
  onScrollToMessage, 
  onReaction, 
  onExpire, 
  onStickerClick,
  onDeleteMessage,
  onCancelUpload,
  onViewMedia,
  onViewProfile,
  onPinMessage,
  onEditInitiated,
  onForwardInitiated,
  onSelectInitiated,
  isMultiSelectMode = false,
  isSelected = false,
  isReplyingTarget = false,
  isFlashed = false,
  onToggleSelect,
  sessionToken,
  allMessages
}: ChatMessageProps) {
  const [showReactionMenu, setShowReactionMenu] = useState(false);
  const [showExtendedReactions, setShowExtendedReactions] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [isCopiedFlashed, setIsCopiedFlashed] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const isPending = message.id.startsWith("temp-");
  const payloadObj = message.payload 
    ? (typeof message.payload === "string" ? JSON.parse(message.payload) : message.payload)
    : null;
  const timerDuration = payloadObj?.expiresIn || 0;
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
  const hasReaction = !!(message.reaction || message.aiReaction);
  const [stickerLoaded, setStickerLoaded] = useState(false);
  const [interactAnim, setInteractAnim] = useState(false);
  const emojiSegments = message.content ? getEmojiSegments(message.content) : [];
  const isEmojiOnly = emojiSegments.length > 0;
  const isHighlighted = isSelected || isReplyingTarget || isFlashed || isCopiedFlashed;

  const formattedTime = (() => {
    try {
      return new Date(message.timestamp).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      });
    } catch {
      return "";
    }
  })();

  useEffect(() => {
    if (interactAnim) {
      const t = setTimeout(() => setInteractAnim(false), 800);
      return () => clearTimeout(t);
    }
  }, [interactAnim]);

  useEffect(() => {
    if (!showReactionMenu) return;

    const handleGlobalClose = (e: Event) => {
      if (popoverRef.current && popoverRef.current.contains(e.target as Node)) {
        return;
      }
      setShowReactionMenu(false);
      setShowExtendedReactions(false);
    };

    document.addEventListener("mousedown", handleGlobalClose, true);
    document.addEventListener("touchstart", handleGlobalClose, true);
    window.addEventListener("scroll", handleGlobalClose, true);
    window.addEventListener("focusin", handleGlobalClose);

    return () => {
      document.removeEventListener("mousedown", handleGlobalClose, true);
      document.removeEventListener("touchstart", handleGlobalClose, true);
      window.removeEventListener("scroll", handleGlobalClose, true);
      window.removeEventListener("focusin", handleGlobalClose);
    };
  }, [showReactionMenu]);

  const handleTouchStart = (e: React.TouchEvent) => { 
    touchStartX.current = e.touches[0].clientX; 
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    const diff = touchStartX.current - e.touches[0].clientX; // Dragging to the left (Telegram behavior)
    if (diff > 0) {
      setSwipeOffset(-Math.min(diff, 70));
    } else {
      setSwipeOffset(0);
    }
  };
  const handleTouchEnd = () => {
    if (swipeOffset < -45 && onReply) {
      if (navigator.vibrate) navigator.vibrate(10); // Native vibration tick
      onReply(message);
    }
    setSwipeOffset(0);
    const now = Date.now();
    if (now - lastTapTime.current < 300 && onReaction)
      onReaction(message.id, message.reaction === "❤️" ? null : "❤️");
    lastTapTime.current = now;
  };

  // Dynamic color/shade configurations for highlighted/default states (subtle matching shades)
  const bubbleBgClass = isUser
    ? (isHighlighted
        ? "bg-[#daf6d3] dark:bg-[#0d6b49]"
        : "bg-chat-sent-bg")
    : (isHighlighted
        ? "bg-[#f0f2f5] dark:bg-[#243139]"
        : "bg-chat-received-bg");

  const bubbleTextClass = isUser ? "text-chat-sent-fg" : "text-chat-received-fg";

  const timestampTextClass = isUser
    ? (isHighlighted
        ? "text-chat-sent-fg/70 font-medium"
        : "text-chat-sent-fg/50")
    : (isHighlighted
        ? "text-chat-received-fg/70 font-medium"
        : "text-chat-received-fg/50");

  const editedTextClass = isUser
    ? (isHighlighted
        ? "text-chat-sent-fg/50"
        : "text-chat-sent-fg/40")
    : (isHighlighted
        ? "text-chat-received-fg/50"
        : "text-chat-received-fg/40");

  // Reaction badge background colors (subtle matching shades)
  const partnerReactionBgClass = isUser
    ? (isHighlighted
        ? "bg-[#daf6d3] dark:bg-[#0d6b49] text-chat-sent-fg"
        : "bg-white dark:bg-zinc-800 text-foreground")
    : (isHighlighted
        ? "bg-[#f0f2f5] dark:bg-[#243139] text-chat-received-fg"
        : "bg-white dark:bg-zinc-800 text-foreground");

  const userReactionBgClass = isUser
    ? (isHighlighted
        ? "bg-[#c5ecbd] dark:bg-[#0a5238]"
        : "bg-emerald-50 dark:bg-emerald-950/65")
    : (isHighlighted
        ? "bg-[#e2e5e9] dark:bg-[#1c272e]"
        : "bg-emerald-50 dark:bg-emerald-950/65");

  return (
    <div
      className={cn("flex gap-3 relative group transition-all duration-200 select-text items-center w-full",
        isUser ? "justify-end" : "justify-start",
        isCovered && "blur-[6px] select-none pointer-events-none opacity-60",
        isMultiSelectMode && "cursor-pointer"
      )}
      style={{ transform: isMultiSelectMode ? "none" : `translateX(${swipeOffset}px)`, transition: swipeOffset === 0 ? "transform 0.2s ease-out" : "none" }}
      onTouchStart={isMultiSelectMode ? undefined : handleTouchStart} 
      onTouchMove={isMultiSelectMode ? undefined : handleTouchMove} 
      onTouchEnd={isMultiSelectMode ? undefined : handleTouchEnd}
      onClick={() => {
        if (isMultiSelectMode) {
          onToggleSelect?.(message.id);
        }
      }}
      onDoubleClick={(e) => {
        if (!isMultiSelectMode && onReply) {
          e.preventDefault();
          onReply(message);
        }
      }}
    >

      {isMultiSelectMode && (
        <div className="shrink-0 animate-in fade-in slide-in-from-left-2 duration-200 select-none mr-2">
          {isSelected ? (
            <div className="size-5 rounded-full bg-primary flex items-center justify-center shadow-md border border-primary animate-in zoom-in-75 duration-150">
              <Check className="size-3 text-primary-foreground stroke-[3.5]" />
            </div>
          ) : (
            <div className="size-5 rounded-full border-[1.8px] border-muted-foreground/45 bg-background/20 backdrop-blur-xs transition-all duration-200 hover:border-muted-foreground/60" />
          )}
        </div>
      )}

      {swipeOffset < -10 && !isMultiSelectMode && (
        <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full pr-4 opacity-80 animate-in zoom-in duration-150">
          <div className="size-8 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-foreground shrink-0"><path d="M9 17H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-4"/><polyline points="12 13 9 10 12 7"/><path d="M9 10h11"/></svg>
          </div>
        </div>
      )}

      {/* Quick Actions Capsule on Hover (Desktop Only) */}
      {!isMultiSelectMode && (
        <div 
          className={cn(
            "hidden md:flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-background/95 dark:bg-zinc-800/95 border border-border/60 shadow-md rounded-full p-1 z-30 shrink-0 self-center",
            isUser ? "mr-2 order-first" : "ml-2 order-last"
          )}
        >
          {/* Reply */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onReply?.(message);
            }}
            className="p-1 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            title="Reply"
          >
            <Reply className="size-3.5" />
          </button>

          {/* Copy */}
          {message.content && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                navigator.clipboard.writeText(message.content);
                setIsCopiedFlashed(true);
                setTimeout(() => setIsCopiedFlashed(false), 400);
              }}
              className="p-1 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
              title="Copy text"
            >
              <Copy className="size-3.5" />
            </button>
          )}

          {/* Forward */}
          {onForwardInitiated && !message.viewOnce && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onForwardInitiated(message);
              }}
              className="p-1 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
              title="Forward message"
            >
              <Forward className="size-3.5" />
            </button>
          )}

          {/* Edit (only if editable: sender and sent < 15 mins ago) */}
          {isUser && message.content && onEditInitiated && (() => {
            const maxAgeMs = 15 * 60 * 1000;
            const sentTime = new Date(message.timestamp).getTime();
            const isEditable = (Date.now() - sentTime) < maxAgeMs;
            if (!isEditable) return null;
            return (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEditInitiated?.(message);
                }}
                className="p-1 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                title="Edit message"
              >
                <Pencil className="size-3.5" />
              </button>
            );
          })()}

          {/* Pin message */}
          {onPinMessage && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onPinMessage(message);
              }}
              className="p-1 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
              title="Pin message"
            >
              <Pin className="size-3.5 rotate-45" />
            </button>
          )}

          {/* Delete */}
          {onDeleteMessage && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteMessage(message.id);
              }}
              className="p-1 rounded-full hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition-colors"
              title="Delete"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col max-w-[72%] md:max-w-[65%] gap-1">
        <div 
          onClick={(e) => {
            const target = e.target as HTMLElement;
            if (
              target.closest("button") || 
              target.closest("audio") || 
              target.closest("a")
            ) {
              return;
            }

            if (isMultiSelectMode) {
              e.stopPropagation();
              onToggleSelect?.(message.id);
              return;
            }

            if (onReaction) {
              if (navigator.vibrate) navigator.vibrate(15);
              setShowReactionMenu(p => !p);
              setShowExtendedReactions(false);
            }
          }}
          className={cn(
            "relative transition-all duration-150 cursor-pointer select-none rounded-2xl message-bubble",
            (message.isSticker || isEmojiOnly || message.type === "video_note" || (message.imageUrl && !message.isSticker) || message.viewOnce) && !message.payload?.forwarded_from
              ? "bg-transparent p-0 shadow-none border-0 min-w-0"
              : cn(
                  isUser
                    ? (isGroupLast 
                        ? "rounded-l-2xl rounded-tr-none rounded-br-[5px] shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]" 
                        : (isGroupFirst 
                            ? "rounded-l-2xl rounded-tr-[5px] rounded-br-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]" 
                            : "rounded-l-2xl rounded-r-[5px] shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]"))
                    : (isGroupLast 
                        ? "rounded-r-2xl rounded-tl-none rounded-bl-[5px] shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]" 
                        : (isGroupFirst 
                            ? "rounded-r-2xl rounded-tl-[5px] rounded-bl-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]" 
                            : "rounded-r-2xl rounded-l-[5px] shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]")),
                  bubbleBgClass,
                  bubbleTextClass,
                  "pt-[6px] px-3",
                  (message.reaction || message.aiReaction) ? "pb-[36px]" : "pb-[6px]",
                  (message.reaction && message.aiReaction) 
                    ? "min-w-[170px]" 
                    : (message.reaction || message.aiReaction) 
                    ? "min-w-[135px]" 
                    : "min-w-[76px]"
                )
          )}
        >
          {/* Telegram-style Forwarded Sender Header */}
          {message.payload?.forwarded_from && (
            (() => {
              const isSenderDeleted = message.payload.forwarded_from.isDeleted || 
                                     message.payload.forwarded_from.name === "Deleted Account" || 
                                     !message.payload.forwarded_from.name;

              if (isSenderDeleted) {
                return (
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold mb-2 select-none leading-none z-10 relative text-muted-foreground/60 border-b border-border/10 pb-1.5 pt-1">
                    <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" className="rotate-0 shrink-0 opacity-80 text-muted-foreground"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>
                    <span className="flex items-center gap-1 font-extrabold italic tracking-wide">
                      <span>👻</span>
                      <span>Deleted Account</span>
                    </span>
                  </div>
                );
              }

              return (
                <div className="flex items-center gap-1.5 text-[11px] font-semibold mb-2 select-none leading-none z-10 relative text-sky-600 dark:text-sky-400 border-b border-border/10 pb-1.5 pt-1">
                  <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" className="rotate-0 shrink-0 opacity-80 text-muted-foreground"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (onViewProfile && message.payload?.forwarded_from) {
                        onViewProfile({
                          id: message.payload.forwarded_from.id,
                          name: message.payload.forwarded_from.name,
                          username: message.payload.forwarded_from.username || "user",
                          pfpUrl: message.payload.forwarded_from.pfpUrl || message.payload.forwarded_from.pfp_url || null,
                          role: "user"
                        });
                      }
                    }}
                    className="font-extrabold hover:underline cursor-pointer tracking-wide flex items-center gap-1.5"
                  >
                    <span>{message.payload.forwarded_from.name}</span>
                    {message.payload.forwarded_from.username && (
                      <span className="text-[10px] text-muted-foreground/80 font-medium normal-case font-mono">
                        @{message.payload.forwarded_from.username.replace(/^@/, "")}
                      </span>
                    )}
                  </button>
                </div>
              );
            })()
          )}
          {message.isAdminVisibleDeleted && (
            <div className="flex items-center gap-1 text-[11px] font-semibold text-rose-500/80 mb-1 select-none font-mono">
              <Trash2 className="size-3" />
              <span>Deleted (Admin view)</span>
            </div>
          )}
          {message.replyTo && (
            (() => {
              const isParentDeleted = allMessages
                ? !allMessages.some((m) => m.id === message.replyTo?.id && !m.isDeleted && !m.isAdminVisibleDeleted)
                : false;

              if (isParentDeleted) {
                return (
                  <div 
                    className="text-left px-2 py-1 rounded-r-[4px] rounded-l-[2px] border-l-[3px] mt-0.5 mb-1.5 transition-all duration-150 select-none block w-full bg-black/[0.02] dark:bg-white/[0.02] border-zinc-400 dark:border-zinc-650 opacity-60"
                  >
                    <span className="font-bold text-[12px] block text-muted-foreground">
                      {message.replyTo?.sender === "user" ? "You" : partnerName}
                    </span>
                    <span className={cn(
                      "flex items-center gap-1.5 text-[13px] mt-0.5 leading-tight italic font-normal block",
                      isUser ? "text-chat-sent-fg" : "text-chat-received-fg"
                    )}>
                      <span>👻</span>
                      <span>Deleted message</span>
                    </span>
                  </div>
                );
              }

              return (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onScrollToMessage?.(message.replyTo!.id);
                  }}
                  className={cn(
                    "text-left px-2 py-0.5 rounded-r-[4px] rounded-l-[2px] border-l-[3px] mt-0.5 mb-1.5 transition-all duration-150 select-none block w-full hover:brightness-[0.97] active:scale-[0.99] origin-left bg-black/[0.04] dark:bg-white/[0.05]",
                    message.replyTo.sender === "user"
                      ? "border-emerald-500 dark:border-emerald-400"
                      : "border-sky-500 dark:border-sky-400"
                  )}
                >
                  <span className={cn("font-bold text-[13px] block",
                    message.replyTo.sender === "user"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-sky-600 dark:text-sky-400"
                  )}>
                    {message.replyTo.senderName && message.replyTo.senderName !== "Partner"
                      ? message.replyTo.senderName
                      : (message.replyTo.sender === "user" ? "You" : partnerName)}
                  </span>
                  {(() => {
                    const rawContent = message.replyTo.content || "[Media]";
                    const cleanContent = rawContent.replace(/\n/g, " ");
                    const truncatedContent = cleanContent.length > 42 
                      ? cleanContent.slice(0, 39) + "..." 
                      : cleanContent;
                    return (
                      <span className={cn("line-clamp-1 truncate text-[14px] mt-0.5 leading-tight opacity-75 font-normal block",
                        isUser ? "text-chat-sent-fg" : "text-chat-received-fg"
                      )}>
                        {truncatedContent}
                      </span>
                    );
                  })()}
                </button>
              );
            })()
          )}
          {/* Sticker display */}
          {message.isSticker && message.imageUrl && (
            <div 
              onClick={() => onStickerClick?.(message.imageUrl!)}
              className="relative min-w-[130px] min-h-[130px] max-w-[170px] max-h-[170px] select-none cursor-pointer group/sticker flex items-center justify-center"
              title="Click to view pack"
            >
              {!stickerLoaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-muted/20 dark:bg-muted/10 rounded-2xl border border-border/20 shadow-inner animate-pulse size-full min-w-[130px] min-h-[130px]">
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
            </div>
          )}

          {/* Secure View Once / Disappearing Media */}
          {message.viewOnce && (
            <div className="mb-2">
              {isUser ? (
                <div className="flex items-center gap-2.5 py-2.5 px-4 bg-black/20 text-white rounded-[16px] border border-white/10 select-none text-[12.5px] font-semibold tracking-tight shadow-inner">
                  {message.isOpened ? (
                    <>
                      <CheckCheck className="size-3.5 text-emerald-300" />
                      <span>{getExpiredLabel(message.type)}</span>
                    </>
                  ) : payloadObj?.isWatching ? (
                    <>
                      <Clock className="size-3.5 text-amber-300 animate-pulse" />
                      <span className="text-amber-300 font-bold">Receiver is watching...</span>
                    </>
                  ) : (
                    <>
                      <Clock className="size-3.5 opacity-70" />
                      <span>Disappearing {message.type === "voice" ? "voice" : message.type === "video_note" ? "video" : "photo"} ({timerDuration === 10 ? "10s" : timerDuration === 5 ? "5s" : "One-time"})</span>
                    </>
                  )}
                </div>
              ) : (
                <DisappearingMedia
                  message={message}
                  isUser={isUser}
                  sessionToken={sessionToken}
                  onCancelUpload={onCancelUpload}
                />
              )}
            </div>
          )}

          {/* Rectangular Video Note player (Instagram style) */}
          {message.type === "video_note" && message.videoUrl && !message.viewOnce && (
            <div className="mb-1 flex justify-start select-none max-w-[210px]">
              <div className="relative w-[200px] h-[280px] rounded-2xl overflow-hidden border border-black/[0.04] dark:border-border/30 bg-background/80 backdrop-blur-md flex items-center justify-center group shadow-md">
                <video
                  src={message.videoUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    e.currentTarget.muted = !e.currentTarget.muted;
                  }}
                  className="w-full h-full object-cover scale-x-[-1] cursor-pointer"
                />
                {isPending ? (
                  renderUploadProgressOverlay(message.uploadProgress, onCancelUpload ? () => onCancelUpload(message.id) : undefined)
                ) : (
                  <>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onViewMedia?.(message.id);
                      }}
                      className="absolute top-2.5 right-2.5 size-7 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer shadow-md z-20 hover:scale-105 active:scale-95 border border-white/10"
                      title="Fullscreen"
                    >
                      <Maximize2 className="size-3.5" />
                    </button>
                    <div className="absolute bottom-2.5 right-2.5 bg-black/60 text-white text-[10px] px-2.5 py-0.5 rounded-full font-bold backdrop-blur-xs flex items-center gap-1 select-none pointer-events-none group-hover:bg-black/85 transition-colors">
                      <span>🔊 Tap Audio</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Image — normal player, no expiry */}
          {message.imageUrl && !message.isSticker && !message.viewOnce && (
            <div className="mb-2">
              <div 
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isPending) onViewMedia?.(message.id);
                }}
                className="relative max-w-full rounded-2xl overflow-hidden shadow-xs border border-black/[0.03] dark:border-white/[0.03] inline-block cursor-pointer hover:brightness-95 transition-all"
              >
                <img
                  src={message.imageUrl}
                  alt="attached file"
                  className="max-w-full max-h-64 object-cover select-none"
                  draggable={false}
                />
                {isPending && renderUploadProgressOverlay(message.uploadProgress, onCancelUpload ? () => onCancelUpload(message.id) : undefined)}
              </div>
            </div>
          )}

          {/* Document / Generic File Card */}
          {message.type === "file" && message.fileUrl && !message.viewOnce && (
            <div className="mb-2 max-w-[240px] bg-black/[0.03] dark:bg-white/[0.04] p-3 rounded-2xl border border-black/[0.05] dark:border-white/[0.05] flex items-center gap-3 relative overflow-hidden">
              <div className="size-10 rounded-lg bg-[#2481cc]/15 text-[#2481cc] flex items-center justify-center shrink-0">
                <DownloadIcon className="size-5" />
              </div>
              <div className="flex-1 min-w-0 flex flex-col">
                <span className="text-[13px] font-bold text-foreground truncate select-all">
                  {message.content || message.fileUrl.split("/").pop() || "Attachment"}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono">
                  File Attachment
                </span>
              </div>
              {isPending ? (
                renderUploadProgressOverlay(message.uploadProgress, onCancelUpload ? () => onCancelUpload(message.id) : undefined)
              ) : (
                <a 
                  href={message.fileUrl} 
                  download
                  target="_blank" 
                  rel="noreferrer"
                  className="size-8 rounded-full bg-[#2481cc]/10 hover:bg-[#2481cc]/20 text-[#2481cc] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <DownloadIcon className="size-4" />
                </a>
              )}
            </div>
          )}

          {/* Audio — normal player, no expiry */}
          {message.audioUrl && !message.viewOnce && (
            <div className={cn("py-0.5", message.content && "mb-2")}>
              <AudioPlayer
                url={message.audioUrl}
                isUser={isUser}
              />
            </div>
          )}

          {/* Premium Typing Dots Indicator */}
          {!message.content && !message.imageUrl && !message.audioUrl && !message.videoUrl && !message.fileUrl && !message.viewOnce && (
            <div className="flex items-center gap-1.5 py-2 px-1.5 select-none text-muted-foreground/80 dark:text-muted-foreground/60">
              <div className="size-2 rounded-full bg-current animate-[pulse_1s_infinite_0ms]" />
              <div className="size-2 rounded-full bg-current animate-[pulse_1s_infinite_200ms]" />
              <div className="size-2 rounded-full bg-current animate-[pulse_1s_infinite_400ms]" />
            </div>
          )}

          {message.content && (
            (() => {
              const segments = getEmojiSegments(message.content);
              if (segments.length > 0) {
                let fontSize = "text-xl";
                if (segments.length === 1) fontSize = "text-[64px] leading-none py-2";
                else if (segments.length === 2) fontSize = "text-[48px] leading-none py-2";
                else if (segments.length === 3) fontSize = "text-[38px] leading-none py-2";
                else fontSize = "text-[28px] leading-normal py-1";

                return (
                  <p
                    onClick={() => {
                      if (navigator.vibrate) navigator.vibrate(15);
                      setInteractAnim(false);
                      setTimeout(() => setInteractAnim(true), 10);
                    }}
                    className={cn(
                      "select-none flex items-center justify-center cursor-pointer transition-transform origin-center duration-300 font-sans",
                      fontSize,
                      interactAnim ? "animate-emoji-interact" : (message.content.trim() === "❤️" ? "animate-[pulse_1.2s_infinite]" : "")
                    )}
                  >
                    {message.content.trim()}
                  </p>
                );
              }

              const lines = message.content.split("\n");
              const shouldTruncate = message.content.length > 400 || lines.length > 6;
              const displayText = shouldTruncate && !expanded
                ? lines.length > 6
                  ? lines.slice(0, 5).join("\n") + "..."
                  : message.content.slice(0, 360) + "..."
                : message.content;
              return (
                <div className="flex flex-col gap-1">
                  <p className="text-[15px] leading-[1.45] font-normal whitespace-pre-wrap break-words relative">
                    {displayText}
                    {!hasReaction && (
                      <span className={cn("inline-flex items-center gap-0.5 ml-2 select-none align-baseline text-[9.5px] translate-y-[1px] font-normal", timestampTextClass)}>
                        {message.isEdited && (
                          <span className={cn("mr-[2px]", editedTextClass)}>edited</span>
                        )}
                        <span>{formattedTime}</span>
                        {isUser && (
                          message.isRead ? (
                            <CheckCheck className="size-[12px] text-sky-400 dark:text-sky-400 animate-in zoom-in-75 slide-in-from-left-1 duration-200" />
                          ) : (
                            <Check className="size-[12px] text-chat-sent-fg/40" />
                          )
                        )}
                      </span>
                    )}
                    {hasReaction && (
                      <span 
                        className="inline-block align-middle select-none pointer-events-none" 
                        style={{ 
                          width: isUser 
                            ? (message.isEdited ? "68px" : "44px") 
                            : (message.isEdited ? "56px" : "32px"),
                          height: "1px"
                        }} 
                      />
                    )}
                  </p>
                  {shouldTruncate && (
                    <button
                      onClick={() => setExpanded(!expanded)}
                      className="text-xs font-semibold hover:underline w-fit self-start mt-1 transition-colors opacity-80 hover:opacity-100"
                    >
                      {expanded ? "Read Less" : "Read More"}
                    </button>
                  )}
                </div>
              );
            })()
          )}
          {/* Circular/Overlapping Reaction Badges (Telegram-style pills) */}
          {(message.reaction || message.aiReaction) && (() => {
            const hasBoth = message.reaction && message.aiReaction;
            const badgePosition = "left-[9px]";

            if (hasBoth) {
              return (
                <div
                  className={cn(
                    "absolute bottom-[5px] z-30 h-[26px] rounded-full shadow-[0_1px_1.5px_rgba(0,0,0,0.08)] flex items-center gap-1.5 px-2 py-0.5 select-none animate-in zoom-in-75 duration-150 border border-black/[0.04] dark:border-white/[0.04]",
                    userReactionBgClass,
                    badgePosition
                  )}
                >
                  <span className="text-[14px] leading-none select-none">{message.aiReaction} {message.reaction}</span>
                  <div className="flex -space-x-1.5 items-center shrink-0">
                    <span className="size-[18px] rounded-full bg-sky-500 text-white font-bold text-[9px] flex items-center justify-center shrink-0 border border-background dark:border-zinc-900">{partnerInitial}</span>
                    <span className="size-[18px] rounded-full bg-emerald-600 dark:bg-emerald-400 text-white dark:text-zinc-950 font-bold text-[9px] flex items-center justify-center shrink-0 border border-background dark:border-zinc-900">Y</span>
                  </div>
                </div>
              );
            }

            const isUserReaction = !!message.reaction;
            const singleReaction = message.reaction || message.aiReaction;
            return (
              <div
                className={cn(
                  "absolute bottom-[5px] z-30 h-[26px] rounded-full shadow-[0_1px_1.5px_rgba(0,0,0,0.08)] flex items-center gap-1.5 px-2 py-0.5 select-none animate-in zoom-in-75 duration-150 border border-black/[0.04] dark:border-white/[0.04]",
                  isUserReaction ? userReactionBgClass : partnerReactionBgClass,
                  badgePosition
                )}
              >
                <span className="text-[14px] leading-none select-none">{singleReaction}</span>
                <span className={cn(
                  "size-[18px] rounded-full text-white font-bold text-[9.5px] flex items-center justify-center shrink-0 border border-background dark:border-zinc-900",
                  isUserReaction 
                    ? "bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950" 
                    : "bg-sky-500"
                )}>
                  {isUserReaction ? "Y" : partnerInitial}
                </span>
              </div>
            );
          })()}

          {/* Timestamp on the opposite corner of reactions (only when reactions exist) */}
          {(!message.isSticker && !isEmojiOnly && hasReaction) && (() => {
            const timePosition = "right-[9px]";
            const bottomOffset = "bottom-[6px]";
            return (
              <div 
                className={cn(
                  "absolute flex items-center gap-1 z-20 select-none pointer-events-none",
                  bottomOffset,
                  timePosition
                )}
              >
                {message.isEdited && (
                  <span className={cn("text-[9.5px] font-normal tracking-tight mr-[1px]", editedTextClass)}>
                    edited
                  </span>
                )}
                <span className={cn("text-[9.5px] font-normal tracking-tight", timestampTextClass)}>
                  {formattedTime}
                </span>
                {isUser && (
                  message.isRead ? (
                    <CheckCheck className="size-[13px] text-sky-400 dark:text-sky-400 animate-in zoom-in-75 slide-in-from-left-1 duration-200" />
                  ) : (
                    <Check className="size-[13px] text-chat-sent-fg/40" />
                  )
                )}
              </div>
            );
          })()}

          {/* Integrated Context Menu Popover (Reactions + Actions) */}
          {showReactionMenu && (
            <div 
              ref={popoverRef}
              className={cn(
                "absolute bottom-full mb-2.5 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150 p-1.5 border border-border bg-popover/98 dark:bg-popover/98 backdrop-blur-md shadow-2xl rounded-2xl w-[220px]",
                isUser ? "right-0" : "left-0"
              )}
            >
              {showExtendedReactions ? (
                <div className="flex flex-col gap-1.5 p-1" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-between items-center px-1 pb-1 border-b border-border/60">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Reactions</span>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setShowExtendedReactions(false); }}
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
                        className="text-lg hover:scale-125 transition-transform p-1 select-none flex items-center justify-center rounded-lg hover:bg-accent active:bg-accent/80"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col" onClick={(e) => e.stopPropagation()}>
                  {/* Quick Reactions Row */}
                  <div className="flex items-center justify-between px-1 py-0.5 border-b border-border/30 pb-1.5 mb-1.5">
                    {quickEmojis.map(emoji => (
                      <button
                        key={emoji}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (navigator.vibrate) navigator.vibrate(20);
                          handleSelectEmoji(emoji);
                          setShowReactionMenu(false);
                        }}
                        className="text-[17px] hover:scale-130 transition-transform select-none active:scale-90"
                      >
                        {emoji}
                      </button>
                    ))}
                    <button
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setTimeout(() => {
                          setShowExtendedReactions(true); 
                        }, 50);
                      }}
                      className="text-sm hover:scale-130 transition-transform select-none text-muted-foreground hover:text-foreground font-bold active:scale-90"
                      title="More emojis"
                    >
                      ＋
                    </button>
                  </div>

                  {/* Actions List */}
                  <div className="flex flex-col gap-0.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onReply?.(message);
                        setShowReactionMenu(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-accent text-left transition-colors text-foreground"
                    >
                      <Reply className="size-3.5 text-muted-foreground" />
                      <span>Reply</span>
                    </button>

                    {message.content && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(message.content);
                          setIsCopiedFlashed(true);
                          setTimeout(() => setIsCopiedFlashed(false), 400);
                          setShowReactionMenu(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-accent text-left transition-colors text-foreground"
                      >
                        <Copy className="size-3.5 text-muted-foreground" />
                        <span>Copy Text</span>
                      </button>
                    )}

                    {isUser && message.content && (() => {
                      const maxAgeMs = 15 * 60 * 1000;
                      const sentTime = new Date(message.timestamp).getTime();
                      const isEditable = (Date.now() - sentTime) < maxAgeMs;
                      if (!isEditable) return null;
                      return (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditInitiated?.(message);
                            setShowReactionMenu(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-accent text-left transition-colors text-foreground"
                        >
                          <Pencil className="size-3.5 text-muted-foreground" />
                          <span>Edit Message</span>
                        </button>
                      );
                    })()}

                    {!message.viewOnce && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onForwardInitiated?.(message);
                          setShowReactionMenu(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-accent text-left transition-colors text-foreground"
                      >
                        <Share2 className="size-3.5 text-muted-foreground" />
                        <span>Forward</span>
                      </button>
                    )}

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectInitiated?.(message);
                        setShowReactionMenu(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-accent text-left transition-colors text-foreground"
                    >
                      <Check className="size-3.5 text-muted-foreground stroke-[2.5]" />
                      <span>Select</span>
                    </button>

                    {onPinMessage && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onPinMessage(message);
                          setShowReactionMenu(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-accent text-left transition-colors text-foreground"
                      >
                        <Pin className="size-3.5 text-muted-foreground rotate-45" />
                        <span>Pin Message</span>
                      </button>
                    )}

                    {onDeleteMessage && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteMessage(message.id);
                          setShowReactionMenu(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-destructive/10 hover:text-destructive text-left transition-colors text-destructive"
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
