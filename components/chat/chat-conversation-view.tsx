"use client";

import { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { XIcon, PaperclipIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import { ChatMessage } from "./chat-message";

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
}

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const ss = s % 60;
  return `${m}:${String(ss).padStart(2, "0")}`;
}

function formatLastSeen(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

interface ChatConversationViewProps {
  messages: Message[];
  message: string;
  onMessageChange: (value: string) => void;
  onSend: (content: string, replyTo?: ReplyTo) => void;
  onReset: () => void;
  imageUrl?: string | null;
  onImageChange?: (url: string | null) => void;
  onReaction?: (messageId: string, emoji: string | null) => void;
  queueStatus?: { position: number; total: number } | null;
  timerEndsAt?: number | null;
  adminLastSeen?: number | null;
}

export function ChatConversationView({
  messages,
  message,
  onMessageChange,
  onSend,
  onReset,
  imageUrl,
  onImageChange,
  onReaction,
  queueStatus,
  timerEndsAt,
  adminLastSeen,
}: ChatConversationViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const [replyingTo, setReplyingTo] = useState<ReplyTo | null>(null);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  // Timer countdown
  useEffect(() => {
    if (!timerEndsAt) { setTimeLeft(null); return; }
    const tick = () => {
      const remaining = Math.max(0, timerEndsAt - Date.now());
      setTimeLeft(remaining);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timerEndsAt]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      if (onImageChange) onImageChange(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleReply = (msg: Message) => {
    setReplyingTo({
      id: msg.id,
      content: msg.content || (msg.imageUrl ? "[Image]" : ""),
      sender: msg.sender,
    });
    textareaRef.current?.focus();
  };

  const handleSend = () => {
    if (!message.trim() && !imageUrl) return;
    onSend(message, replyingTo || undefined);
    setReplyingTo(null);
  };

  const handleScrollToMessage = (id: string) => {
    const el = messageRefs.current.get(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-2", "ring-primary/40", "rounded-xl");
      setTimeout(() => {
        el.classList.remove("ring-2", "ring-primary/40", "rounded-xl");
      }, 1500);
    }
  };

  const setMessageRef = (id: string, el: HTMLDivElement | null) => {
    if (el) {
      messageRefs.current.set(id, el);
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* ── Header bar ── */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/50 sticky top-0 z-50 bg-background/80 backdrop-blur-md shadow-sm">
        {/* Admin online status */}
        <div className="flex-1">
          {adminLastSeen && (
            <div className="flex items-center gap-1.5">
              {Date.now() - adminLastSeen < 30000 ? (
                <><span className="size-2 rounded-full bg-emerald-500 animate-pulse" /><span className="text-xs text-muted-foreground">online</span></>
              ) : (
                <><span className="size-2 rounded-full bg-muted-foreground/40" /><span className="text-xs text-muted-foreground">{formatLastSeen(adminLastSeen)}</span></>
              )}
            </div>
          )}
        </div>
        {/* Timer countdown pill */}
        {timeLeft !== null && timeLeft > 0 && (
          <div className="text-xs font-mono px-2 py-1 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20">
            ⏱ {formatTime(timeLeft)}
          </div>
        )}
        <div className="flex-1 flex justify-end gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setPrivacyMode(!privacyMode)}
            className="size-9 rounded-full bg-secondary/50"
            title={privacyMode ? "Show all messages" : "Hide older messages"}
          >
            {privacyMode ? (
              <EyeOffIcon className="size-4 text-muted-foreground" />
            ) : (
              <EyeIcon className="size-4 text-muted-foreground" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onReset}
            className="size-9 rounded-full border border-border/50 bg-secondary/50 hover:bg-destructive/10 hover:text-destructive"
          >
            <XIcon className="size-4 text-muted-foreground" />
          </Button>
        </div>
      </div>

      {/* ── Queue waiting overlay ── */}
      {queueStatus && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-background/95 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4 max-w-xs text-center px-6">
            <div className="text-3xl animate-pulse">{'✦'.repeat(queueStatus.position)}</div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {queueStatus.position === 1
                ? "Almost there. Sit tight."
                : `${queueStatus.position} ahead of you. We'll get there.`}
            </p>
            <div className="flex gap-1 mt-2">
              {Array.from({ length: Math.min(queueStatus.total, 5) }).map((_, i) => (
                <div key={i} className={`h-1 w-6 rounded-full transition-all duration-500 ${
                  i < queueStatus.position - 1 ? 'bg-muted-foreground/20' : i === queueStatus.position - 1 ? 'bg-primary' : 'bg-muted-foreground/10'
                }`} />
              ))}
            </div>
            <p className="text-xs text-muted-foreground/50 mt-2">You can still type — we'll deliver it.</p>
          </div>
        </div>
      )}

      {/* ── Messages area (bottom-anchored like WhatsApp) ── */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto"
      >
        <div className="min-h-full flex flex-col justify-end">
          <div className="max-w-[640px] w-full mx-auto px-3 md:px-6 py-4 space-y-3">
            {messages.map((msg, index) => (
              <div
                key={msg.id}
                ref={(el) => setMessageRef(msg.id, el)}
                className="transition-all duration-300"
              >
                <ChatMessage
                  message={msg}
                  isCovered={privacyMode && index < messages.length - 1}
                  onReply={handleReply}
                  onScrollToMessage={handleScrollToMessage}
                  onReaction={onReaction}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Input area ── */}
      <div className="border-t border-border px-3 md:px-6 py-2">
        <div className="max-w-[640px] mx-auto">
          {/* Reply preview bar */}
          {replyingTo && (
            <div className="flex items-center gap-2 mb-2 px-3 py-2 bg-muted/60 rounded-xl border-l-2 border-primary">
              <div className="flex-1 min-w-0">
                <span className="text-xs font-semibold text-primary">
                  {replyingTo.sender === "user" ? "You" : "Hprime AI"}
                </span>
                <p className="text-xs text-muted-foreground line-clamp-1">
                  {replyingTo.content}
                </p>
              </div>
              <button
                onClick={() => setReplyingTo(null)}
                className="p-1 rounded-full hover:bg-accent shrink-0"
              >
                <XIcon className="size-3.5 text-muted-foreground" />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            {/* Attachment */}
            <div className="shrink-0 pb-1">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileChange}
              />
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => fileInputRef.current?.click()}
                className="size-11 rounded-full border border-border dark:border-input shadow-sm"
              >
                <PaperclipIcon className="size-5 text-muted-foreground" />
              </Button>
            </div>

            {/* Text input + image preview */}
            <div className="flex-1 rounded-2xl border border-border bg-card dark:bg-secondary overflow-hidden">
              {imageUrl && (
                <div className="px-3 pt-2 relative">
                  <div className="relative inline-block">
                    <img src={imageUrl} alt="upload preview" className="h-14 rounded-md border border-border" />
                    <button
                      onClick={() => onImageChange && onImageChange(null)}
                      className="absolute -top-1.5 -right-1.5 bg-destructive text-white rounded-full p-0.5 shadow-md"
                    >
                      <XIcon className="size-3" />
                    </button>
                  </div>
                </div>
              )}
              <Textarea
                ref={textareaRef}
                placeholder="Message..."
                value={message}
                onChange={(e) => {
                  onMessageChange(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
                }}
                className="min-h-[44px] max-h-[120px] resize-none border-0 bg-transparent px-3 py-3 text-[16px] placeholder:text-muted-foreground/50 focus-visible:ring-0 focus-visible:ring-offset-0 overflow-y-auto"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                style={{ height: "44px" }}
              />
            </div>

            {/* Send button */}
            <div className="shrink-0 pb-1">
              <Button
                size="icon"
                onClick={handleSend}
                disabled={!message.trim() && !imageUrl}
                className="size-11 rounded-full shadow-sm"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
