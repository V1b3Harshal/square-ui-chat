"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { XIcon, PaperclipIcon, EyeIcon, EyeOffIcon, MicIcon, StopCircleIcon, Github } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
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
  audioUrl?: string;
  replyTo?: ReplyTo;
  reaction?: string | null;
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
  onVoiceSend?: (audioBase64: string, mimeType: string) => void;
  onReset: () => void;
  imageUrl?: string | null;
  onImageChange?: (url: string | null) => void;
  onReaction?: (messageId: string, emoji: string | null) => void;
  onExpire?: (messageId: string) => void;
  timerEndsAt?: number | null;
  adminLastSeen?: number | null;
  killedReason?: string | null;
}

export function ChatConversationView({
  messages,
  message,
  onMessageChange,
  onSend,
  onVoiceSend,
  onReset,
  imageUrl,
  onImageChange,
  onReaction,
  onExpire,
  timerEndsAt,
  adminLastSeen,
  killedReason,
}: ChatConversationViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);  // gallery only (desktop)
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [showAttachMenu, setShowAttachMenu] = useState(false);

  const [replyingTo, setReplyingTo] = useState<ReplyTo | null>(null);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [showEnded, setShowEnded] = useState(false);

  // ── Voice recording state ──
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMs, setRecordingMs] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/ogg;codecs=opus";
      const mr = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onload = () => {
          const b64 = (reader.result as string).split(",")[1];
          if (b64 && onVoiceSend) onVoiceSend(b64, mimeType);
        };
        reader.readAsDataURL(blob);
      };
      mr.start(100);
      mediaRecorderRef.current = mr;
      setIsRecording(true);
      setRecordingMs(0);
      recordTimerRef.current = setInterval(() => setRecordingMs(p => p + 100), 100);
    } catch {
      alert("Microphone permission denied.");
    }
  }, [onVoiceSend]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setIsRecording(false);
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
  }, []);

  useEffect(() => {
    if (killedReason) setShowEnded(true);
  }, [killedReason]);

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
    // Reset input so same file can be re-selected
    e.target.value = "";
    const reader = new FileReader();
    reader.onload = (ev) => { if (onImageChange) onImageChange(ev.target?.result as string); };
    reader.readAsDataURL(file);
  };

  // Camera capture via getUserMedia — frame goes to canvas, NEVER saved to gallery
  const handleCameraCapture = useCallback(async () => {
    setShowAttachMenu(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      // Create off-screen video + canvas
      const video = document.createElement("video");
      video.srcObject = stream;
      video.setAttribute("playsinline", "true");
      await video.play();
      // Wait one frame to get actual image
      await new Promise(r => setTimeout(r, 200));
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d")?.drawImage(video, 0, 0);
      stream.getTracks().forEach(t => t.stop());
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      if (onImageChange) onImageChange(dataUrl);
    } catch {
      alert("Camera access denied or unavailable.");
    }
  }, [onImageChange]);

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
        <div className="flex-1 flex justify-end items-center gap-1">
          <div className="hidden md:flex items-center gap-1 mr-1">
            <Button variant="ghost" size="icon-sm" asChild>
              <a href="https://github.com" target="_blank" rel="noreferrer">
                <Github className="size-4" />
              </a>
            </Button>
            <ThemeToggle />
          </div>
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

      {/* ── Session ended / replaced banner ── */}
      {showEnded && (
        <div className="mx-3 md:mx-6 mt-2 mb-1 px-4 py-3 rounded-2xl bg-muted/60 border border-border/50 flex items-center gap-3">
          <span className="text-base">{killedReason === "replaced" ? "🌀" : "🌚"}</span>
          <p className="text-xs text-muted-foreground flex-1">
            {killedReason === "replaced"
              ? "Someone else joined. This session ended."
              : killedReason === "timer"
              ? "Time's up. Session closed."
              : "Session ended."}
          </p>
          <button onClick={() => setShowEnded(false)} className="text-muted-foreground/40 hover:text-muted-foreground text-sm">×</button>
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
                  onExpire={onExpire}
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
            {/* Attachment — camera (no save) + gallery */}
            <div className="shrink-0 pb-1 relative">
              {/* Hidden gallery input (desktop / manual pick) */}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={fileInputRef}
                onChange={(e) => { setShowAttachMenu(false); handleFileChange(e); }}
              />
              {/* Attach options popup */}
              {showAttachMenu && (
                <div className="absolute bottom-14 left-0 bg-card border border-border rounded-2xl shadow-xl p-1.5 flex flex-col gap-0.5 z-50 min-w-[140px]">
                  <button
                    onClick={handleCameraCapture}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent text-sm text-left transition-colors"
                  >
                    <span className="text-base">📷</span>
                    <span>Camera</span>
                  </button>
                  <button
                    onClick={() => { setShowAttachMenu(false); fileInputRef.current?.click(); }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent text-sm text-left transition-colors"
                  >
                    <span className="text-base">🖼️</span>
                    <span>Gallery</span>
                  </button>
                </div>
              )}
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setShowAttachMenu(p => !p)}
                className={`size-11 rounded-full border shadow-sm transition-all ${showAttachMenu ? "border-primary/50 bg-primary/5" : "border-border dark:border-input"}`}
              >
                <PaperclipIcon className="size-5 text-muted-foreground" />
              </Button>
            </div>

            {/* Text input + image preview OR recording indicator */}
            {isRecording ? (
              <div className="flex-1 rounded-2xl border border-red-400/50 bg-red-50/10 dark:bg-red-900/10 flex items-center px-4 min-h-[44px]">
                <span className="inline-block size-2 rounded-full bg-red-500 animate-pulse mr-3 shrink-0" />
                <span className="text-sm text-muted-foreground flex-1">Recording…</span>
                <span className="text-sm tabular-nums text-red-500 font-medium">
                  {`${Math.floor(recordingMs / 60000)}:${String(Math.floor((recordingMs % 60000) / 1000)).padStart(2, "0")}`}
                </span>
              </div>
            ) : (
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
            )}

            {/* Mic / Stop button */}
            {onVoiceSend && (
              <div className="shrink-0 pb-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`size-11 rounded-full border shadow-sm transition-all ${
                    isRecording
                      ? "border-red-400/60 bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-100"
                      : "border-border dark:border-input"
                  }`}
                  title={isRecording ? "Stop recording" : "Record voice"}
                >
                  {isRecording
                    ? <StopCircleIcon className="size-5" />
                    : <MicIcon className="size-5 text-muted-foreground" />}
                </Button>
              </div>
            )}

            {/* Send button (hidden while recording) */}
            {!isRecording && (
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
