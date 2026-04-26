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

interface ChatConversationViewProps {
  messages: Message[];
  message: string;
  onMessageChange: (value: string) => void;
  onSend: (content: string, replyTo?: ReplyTo) => void;
  onReset: () => void;
  imageUrl?: string | null;
  onImageChange?: (url: string | null) => void;
}

export function ChatConversationView({
  messages,
  message,
  onMessageChange,
  onSend,
  onReset,
  imageUrl,
  onImageChange,
}: ChatConversationViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const [replyingTo, setReplyingTo] = useState<ReplyTo | null>(null);
  const [privacyMode, setPrivacyMode] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-focus textarea on mount (opens keyboard instantly for emergency chat)
  useEffect(() => {
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 300);
  }, []);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Keyboard-aware: adjust layout when virtual keyboard opens on mobile
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv || !containerRef.current) return;

    const handleResize = () => {
      if (containerRef.current) {
        // Set container height to match visual viewport (excludes keyboard)
        containerRef.current.style.height = `${vv.height}px`;
      }
      // Also scroll to bottom when keyboard appears
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    };

    vv.addEventListener("resize", handleResize);
    handleResize(); // initial call
    return () => vv.removeEventListener("resize", handleResize);
  }, []);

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
    <div ref={containerRef} className="flex h-full flex-col">
      {/* ── Header bar ── */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border/50">
        <div className="flex-1" />
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setPrivacyMode(!privacyMode)}
          className="size-8 rounded-full"
          title={privacyMode ? "Show all messages" : "Hide older messages"}
        >
          {privacyMode ? (
            <EyeOffIcon className="size-4 text-muted-foreground" />
          ) : (
            <EyeIcon className="size-4 text-muted-foreground" />
          )}
        </Button>
        <div className="flex-1 flex justify-end">
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={onReset}
            className="size-8 rounded-full border"
          >
            <XIcon className="size-4" />
          </Button>
        </div>
      </div>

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
                  isCovered={privacyMode && index < messages.length - 2}
                  onReply={handleReply}
                  onScrollToMessage={handleScrollToMessage}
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
                className="size-9 rounded-full border border-border dark:border-input"
              >
                <PaperclipIcon className="size-4 text-muted-foreground" />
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
                  e.target.style.height = Math.min(e.target.scrollHeight, 100) + "px";
                }}
                className="min-h-[42px] max-h-[100px] resize-none border-0 bg-transparent px-3 py-2.5 text-[15px] placeholder:text-muted-foreground/50 focus-visible:ring-0 focus-visible:ring-offset-0 overflow-y-auto"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                style={{ height: "42px" }}
              />
            </div>

            {/* Send button */}
            <div className="shrink-0 pb-1">
              <Button
                size="icon"
                onClick={handleSend}
                disabled={!message.trim() && !imageUrl}
                className="size-9 rounded-full"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
