"use client";

import { useRef, useState, useEffect, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { XIcon, PaperclipIcon, EyeIcon, EyeOffIcon, MicIcon, StopCircleIcon, Github, Smile, MenuIcon, Sticker, Keyboard, Trash2, Check, Star } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { ChatMessage } from "./chat-message";
import { cn } from "@/lib/utils";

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
  aiReaction?: string | null;
  isSticker?: boolean;
  stickerEmoji?: string;
}

interface Sticker {
  file_id: string;
  emoji: string;
  is_video: boolean;
  is_animated: boolean;
  imageUrl: string;
  rawUrl: string;
}

interface StickerSet {
  name: string;
  title: string;
  is_video: boolean;
  is_animated: boolean;
  stickers: Sticker[];
}

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const ss = s % 60;
  return `${m}:${String(ss).padStart(2, "0")}`;
}

const EMOJIS = [
  // Smileys & Emotion
  "😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "🥲", "☺️", "😊", "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰", "😘", "😗", "😙", "😚", "😋", "😛", "😝", "😜", "🤪", "🤨", "🧐", "🤓", "😎", "🥸", "🤩", "🥳", "😏", "😒", "😞", "😔", "😟", "😕", "🙁", "☹️", "😣", "😖", "😫", "😩", "🥺", "😢", "😭", "😤", "😠", "😡", "🤬", "🤯", "😳", "🥵", "🥶", "😱", "😨", "😰", "😥", "😓", "🫣", "🤗", "🫡", "🤔", "🤭", "🤫", "🤥", "😶", "🫥", "😐", "😑", "😬", "🫨", "🙄", "😯", "😦", "😧", "😮", "😲", "🥱", "😴", "🤤", "😪", "😵", "😵‍💫", "🤐", "🥴", "🤢", "🤮", "🤧", "😷", "🤒", "🤕", "🤑", "🤠", "😈", "👿", "👹", "👺", "🤡", "💩", "👻", "💀", "☠️", "👽", "👾", "🤖", "🎃", "😺", "😸", "😹", "😻", "😼", "😽", "🙀", "😿", "😾",
  // Hands & Gestures
  "👋", "🤚", "🖐️", "✋", "🖖", "👌", "🤌", "🤏", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "🖕", "👇", "☝️", "👍", "👎", "✊", "👊", "🤛", "🤜", "👏", "🙌", "👐", "🤲", "🤝", "🙏", "✍️", "💅", "🤳", "💪", "🦾", "🦿", "🦵", "🦶", "👂", "🦻", "👃", "🧠", "🫀", "𫌀", "🦷", "🦴", "👀", "👁️", "👅", "👄", "💋", "🩸",
  // Hearts & Emotion Symbols
  "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❤️‍🔥", "❤️‍🩹", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟", "💥", "💫", "💦", "💨", "🕳️", "💬", "👁️‍🗨️", "🗯️", "💭", "💤",
  // People
  "👶", "👧", "🧒", "👦", "👩", "🧑", "👨", "👵", "🧓", "👴", "👲", "🧕", "👮‍♀️", "👮", "👮‍♂️", "👷‍♀️", "👷", "👷‍♂️", "💂‍♀️", "💂", "💂‍♂️", "🕵️‍♀️", "🕵️", "🕵️‍♂️", "🧑‍⚕️", "🧑‍🎓", "🤵", "👰", "🦸", "🦹", "🎅", "🤶", "👼", "🤰", "🤱",
  // Animals & Nature
  "🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐻‍❄️", "🐨", "🐯", "🦁", "🐮", "🐷", "🐽", "🐸", "🐵", "🙈", "🙉", "🙊", "🐒", "🐔", "🐧", "🐦", "🐤", "🐣", "🐥", "🦆", "🦢", "🦉", "🦅", "🦇", "🐺", "🐗", "🦄", "🐝", "🐛", "🦋", "🐌", "🐞", "🐜", "🕷️", "🕸️", "🦂", "🐢", "🐍", "🦎", "🐙", "🦑", "🦞", "🦀", "🐡", "🐠", "🐟", "🐬", "🐳", "🐋", "🦈", "🐊", "🐅", "🐆", "🦓", "🦍", "🦧", "🐘", "🦛", "🦏", "🐪", "🐫", "🦒", "🦘", "🐃", "🐂", "🐄", "🐎", "🐖", "🐏", "🐑", "🐐", "🦌", "🐕", "🐩", "🐈", "🐇", "🐿️", "🌲", "🌳", "🌴", "🌵", "🌾", "🌿", "🍀", "🍁", "🍂", "🍃",
  // Food & Drink
  "🍏", "🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍈", "🍒", "🍑", "🥭", "🍍", "🥥", "🥝", "🍅", "🍆", "🥑", "🥦", "🥬", "🥒", "🌶️", "🫑", "🧅", "🧄", "🥕", "🌽", "🥔", "🍠", "🥐", "🥯", "🍞", "🥖", "🥨", "🧀", "🥚", "🍳", "🥞", "🧇", "🥓", "🥩", "🍗", "🍖", "🌭", "🍔", "🍟", "🍕", "🥪", "🌮", "🌯", "🥗", "🍿", "🧈", "🧂", "🥫", "🍱", "🍚", "🍜", "🍝", "🍣", "🍤", "🍨", "🍩", "🎂", "🍰", "🧁", "🍫", "🍬", "🍭", "🍮", "🍯", "🍼", "🥛", "☕", "🍵", "🍶", "🍾", "🍷", "🍸", "🍹", "🍺", "🍻", "🥂", "🥃", "🥤", "🧋",
  // Activities & Travel
  "⚽", "🏀", "🏈", "⚾", "🥎", "🎾", "🏐", "🏉", "🎱", "🏓", "🏸", "🏒", "🏹", "🎣", "🥊", "🥋", "⛸️", "🎿", "🛷", "🎯", "🪩", "🎮", "🕹️", "🎰", "🎲", "♟️", "🎭", "🎨", "🚗", "🚕", "🚙", "🚌", "🚎", "🏎️", "🚓", "🚑", "🚒", "🚐", "🛻", "🚚", "🚜", "🚲", "🛴", "🛹", "🏍️", "🚨", "🚇", "✈️", "🚀", "🛸", "🚁", "⛵", "🚢", "⚓",
  // Objects & Symbols
  "⌚", "📱", "📲", "💻", "⌨️", "🖥️", "🖨️", "🖱️", "🦽", "🪙", "💳", "💎", "⚖️", "🧰", "🔧", "🔨", "⚒️", "⚙️", "🧱", "⛓️", "🔫", "💣", "🪓", "🔪", "🗡️", "🛡️", "🚬", "⚰️", "🔮", "💈", "🩺", "💉", "💊", "🩹", "🌡️", "🧹", "🧼", "🧽", "🪣", "🔑", "🗝️", "🪟", "🛋️", "🛏️", "🚪", "📦", "📫", "📜", "📄", "📅", "📈", "📉", "📊", "📁", "✂️", "🖊️", "✏️", "🔍", "🔎", "🔒", "🔓", "🔏", "🔐",
  // Symbols & Flags
  "⚠️", "🚸", "⛔", "🚫", "☢️", "☣️", "⬆️", "↗️", "➡️", "↘️", "⬇️", "↙️", "⬅️", "↖️", "↔️", "↕️", "🔄", "🔙", "🛐", "☮️", "✝️", "☪️", "🕉️", "☸️", "✡️", "🔯", "🧿", "♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓", "⛎", "🔀", "🔁", "🔂", "▶️", "⏩", "◀️", "⏪", "🔼", "📶", "🏳️", "🏴", "🏴‍☠️", "🏁", "🚩", "🏳️‍🌈", "🏳️‍⚧️"
];

const UNIQUE_EMOJIS = Array.from(new Set(EMOJIS));

function formatLastSeen(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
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

function getKitchenCode(emo: string): string {
  const codePoints = Array.from(emo).map(char => char.codePointAt(0)?.toString(16));
  return "u" + codePoints.filter(cp => cp && cp !== "fe0f").join("_u");
}

interface ChatConversationViewProps {
  messages: Message[];
  message: string;
  onMessageChange: (value: string) => void;
  onSend: (content: string, replyTo?: ReplyTo) => void;
  onSendSticker?: (fileId: string, rawUrl: string, replyTo?: ReplyTo) => void;
  onVoiceSend?: (audioBase64: string, mimeType: string, replyTo?: ReplyTo) => void;
  onReset: () => void;
  imageUrl?: string | null;
  onImageChange?: (url: string | null) => void;
  onReaction?: (messageId: string, emoji: string | null) => void;
  onExpire?: (messageId: string) => void;
  timerEndsAt?: number | null;
  adminLastSeen?: number | null;
  killedReason?: string | null;
  onMenuClick?: () => void;
  statusInfo?: { text: string; endsAt: number } | null;
  statusMsgCount?: number;
  playingMemeSound?: string | null;
}

export function ChatConversationView({
  messages,
  message,
  onMessageChange,
  onSend,
  onSendSticker,
  onVoiceSend,
  onReset,
  imageUrl,
  onImageChange,
  onReaction,
  onExpire,
  timerEndsAt,
  adminLastSeen,
  killedReason,
  onMenuClick,
  statusInfo,
  statusMsgCount = 0,
  playingMemeSound,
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
  const [statusTimeLeft, setStatusTimeLeft] = useState<string>("");
  const isSpamLocked = statusInfo !== null && statusTimeLeft !== "" && statusMsgCount >= 10;

  // Sticker pack states
  const [showStickerMenu, setShowStickerMenu] = useState(false);
  const [pickerTab, setPickerTab] = useState<"emojis" | "stickers">("stickers");
  const [stickerSets, setStickerSets] = useState<StickerSet[]>([]);
  const [activeSetIndex, setActiveSetIndex] = useState(0);
  const [loadingStickers, setLoadingStickers] = useState(false);
  const [recentStickers, setRecentStickers] = useState<Sticker[]>([]);

  // Load recently used stickers from local storage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("ghost:recent_stickers");
      if (saved) {
        setRecentStickers(JSON.parse(saved));
      }
    } catch {}
  }, []);

  // Unlock audio context and autoplay on first user interaction
  useEffect(() => {
    const unlock = () => {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        try {
          const context = new AudioCtx();
          if (context.state === "suspended") context.resume();
        } catch {}
      }
      try {
        const dummy = new Audio("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA");
        dummy.volume = 0.01;
        dummy.play().catch(() => {});
      } catch {}
      
      document.removeEventListener("click", unlock, true);
      document.removeEventListener("touchstart", unlock, true);
    };
    document.addEventListener("click", unlock, true);
    document.addEventListener("touchstart", unlock, true);
    return () => {
      document.removeEventListener("click", unlock, true);
      document.removeEventListener("touchstart", unlock, true);
    };
  }, []);

  // Track sticker as recently used when sent
  const trackRecentSticker = useCallback((fileId: string, rawUrl: string, imageUrl: string, isVideo?: boolean) => {
    setRecentStickers(prev => {
      const filtered = prev.filter(s => s.file_id !== fileId);
      const updated: Sticker[] = [
        { 
          file_id: fileId, 
          rawUrl, 
          imageUrl, 
          is_video: isVideo || false,
          is_animated: false,
          emoji: ""
        },
        ...filtered
      ].slice(0, 16);
      try {
        localStorage.setItem("ghost:recent_stickers", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  // Compute sticker sets dynamically to inject recent stickers
  const memoizedStickerSets = useMemo(() => {
    return stickerSets.map(set => {
      if (set.name === "favorites") {
        return {
          ...set,
          title: "Recent",
          stickers: recentStickers.length > 0 
            ? [...recentStickers, ...set.stickers.filter(s => !recentStickers.some(r => r.file_id === s.file_id))]
            : set.stickers
        };
      }
      return set;
    });
  }, [stickerSets, recentStickers]);

  // Load stickers pack list on mount
  useEffect(() => {
    if (onSendSticker && stickerSets.length === 0) {
      setLoadingStickers(true);
      fetch("/api/stickers")
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            // Filter out default packs like "zooit" or "linefriends"
            const filtered = data.filter(set => 
              set.name !== "zooit" && 
              set.name !== "linefriends" && 
              set.name !== "line_friends" &&
              !set.name.toLowerCase().includes("zoo") &&
              !set.name.toLowerCase().includes("line")
            );
            setStickerSets(filtered);
          }
        })
        .catch(err => console.error("Failed to load stickers", err))
        .finally(() => setLoadingStickers(false));
    }
  }, [onSendSticker, stickerSets.length]);

  // Auto-focus input on mount to keep keyboard open during transitions
  useEffect(() => {
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 50);
  }, []);

  // Silently refresh sticker packs in background when picker menu is opened
  useEffect(() => {
    if (showStickerMenu && onSendSticker) {
      const refresh = () => {
        fetch("/api/stickers")
          .then(res => res.json())
          .then(data => {
            if (Array.isArray(data)) {
              const filtered = data.filter(set => 
                set.name !== "zooit" && 
                set.name !== "linefriends" && 
                set.name !== "line_friends" &&
                !set.name.toLowerCase().includes("zoo") &&
                !set.name.toLowerCase().includes("line")
              );
              // Avoid setting state and causing re-renders if no changes are detected
              setStickerSets(prev => {
                if (JSON.stringify(prev) !== JSON.stringify(filtered)) {
                  return filtered;
                }
                return prev;
              });
            }
          })
          .catch(err => console.error("Failed to refresh stickers in background", err));
      };

      refresh();
      const interval = setInterval(refresh, 3000);
      return () => clearInterval(interval);
    }
  }, [showStickerMenu, onSendSticker]);



  // ── Voice recording state ──
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMs, setRecordingMs] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const shouldCancelVoiceRef = useRef(false);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/ogg;codecs=opus";
      const mr = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      shouldCancelVoiceRef.current = false;
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (shouldCancelVoiceRef.current) {
          shouldCancelVoiceRef.current = false;
          return;
        }
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onload = () => {
          const b64 = (reader.result as string).split(",")[1];
          if (b64 && onVoiceSend) onVoiceSend(b64, mimeType, replyingTo || undefined);
          setReplyingTo(null);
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
  }, [onVoiceSend, replyingTo]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setIsRecording(false);
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
  }, []);

  const cancelRecording = useCallback(() => {
    shouldCancelVoiceRef.current = true;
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

  // Busy status countdown timer
  useEffect(() => {
    if (!statusInfo?.endsAt) {
      setStatusTimeLeft("");
      return;
    }
    const updateTimer = () => {
      const remaining = statusInfo.endsAt - Date.now();
      if (remaining <= 0) {
        setStatusTimeLeft("");
        return;
      }
      const secs = Math.floor(remaining / 1000) % 60;
      const mins = Math.floor(remaining / 60000) % 60;
      const hrs = Math.floor(remaining / 3600000) % 24;
      const days = Math.floor(remaining / 86400000);

      const parts = [];
      if (days > 0) parts.push(`${days}d`);
      if (hrs > 0) parts.push(`${hrs}h`);
      if (mins > 0) parts.push(`${mins}m`);
      parts.push(`${secs}s`);

      setStatusTimeLeft(parts.join(" "));
    };
    updateTimer();
    const id = setInterval(updateTimer, 1000);
    return () => clearInterval(id);
  }, [statusInfo]);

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
    reader.onload = (ev) => {
      if (onImageChange) onImageChange(ev.target?.result as string);
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
    };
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
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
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
    if (navigator.vibrate) navigator.vibrate(30);
    onSend(message, replyingTo || undefined);
    setReplyingTo(null);
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.style.height = "auto";
      }
    }, 50);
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

  const handleStickerClick = (imgUrl: string) => {
    let idx = stickerSets.findIndex(set =>
      set.stickers.some(st => st.imageUrl === imgUrl || st.rawUrl === imgUrl)
    );
    // Fallback to favorites/recent pack if unrecognized
    if (idx === -1) {
      idx = stickerSets.findIndex(set => set.name === "favorites");
    }
    setPickerTab("stickers");
    if (idx !== -1) {
      setActiveSetIndex(idx);
    } else if (stickerSets.length > 0) {
      setActiveSetIndex(0);
    }
    setShowStickerMenu(true);
  };

  const setMessageRef = (id: string, el: HTMLDivElement | null) => {
    if (el) {
      messageRefs.current.set(id, el);
    }
  };

  const singleEmojiInput = isSingleEmoji(message) ? message.trim() : "";
  const suggestions = singleEmojiInput
    ? stickerSets.flatMap(set => set.stickers).filter(st => st.emoji.includes(singleEmojiInput))
    : [];

  return (
    <div className="flex h-full flex-col">
      {/* ── Header bar ── */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-sidebar-border sticky top-0 z-50 bg-sidebar/80 dark:bg-sidebar/95 backdrop-blur-md shadow-sm">
        {/* Admin online status */}
        <div className="flex-1 flex items-center gap-2">
          {onMenuClick && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onMenuClick}
              className="md:hidden size-9 rounded-full bg-secondary/50 flex items-center justify-center shrink-0"
              title="Open menu"
            >
              <MenuIcon className="size-5 text-muted-foreground" />
            </Button>
          )}
          {adminLastSeen && (
            <div className="flex items-center gap-1.5">
              {Date.now() - adminLastSeen < 30000 ? (
                <><span className="size-2 rounded-full bg-emerald-500 animate-pulse" /><span className="text-xs text-muted-foreground font-medium">online</span></>
              ) : (
                <><span className="size-2 rounded-full bg-muted-foreground/40" /><span className="text-xs text-muted-foreground font-medium">{formatLastSeen(adminLastSeen)}</span></>
              )}
            </div>
          )}
        </div>
        {/* Timer countdown pill */}
        {timeLeft !== null && timeLeft > 0 && (
          <div className="text-xs font-mono px-2 py-1 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20 font-bold shrink-0">
            ⏱ {formatTime(timeLeft)}
          </div>
        )}
        <div className="flex-1 flex justify-end items-center gap-1.5">
          <div className="flex items-center gap-1.5">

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
          <span className="text-base">
            {killedReason === "replaced" ? "🌀" : killedReason === "inactive" ? "⏱" : "🌚"}
          </span>
          <p className="text-xs text-muted-foreground flex-1">
            {killedReason === "replaced"
              ? "Someone else joined. This session ended."
              : killedReason === "timer"
                ? "Time's up. Session closed."
                : killedReason === "inactive"
                  ? "Session closed due to admin inactivity."
                  : "Session ended."}
          </p>
          <button onClick={() => setShowEnded(false)} className="text-muted-foreground/40 hover:text-muted-foreground text-sm">×</button>
        </div>
      )}

      {/* ── Busy status banner ── */}
      {statusInfo && statusTimeLeft && (
        <div className="mx-3 md:mx-6 mt-2 mb-1 px-4 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-3 animate-in fade-in duration-300">
          <span className="text-base">📢</span>
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest block">
              Busy Status • {statusTimeLeft} remaining
            </span>
            <p className="text-xs text-amber-600 dark:text-amber-400 font-medium truncate">
              {statusInfo.text}
            </p>
          </div>
          <div className="text-[10px] bg-amber-500/20 text-amber-600 dark:text-amber-400 px-2.5 py-0.5 rounded-full font-bold">
            {statusMsgCount}/10 Msg
          </div>
        </div>
      )}

      {/* ── Messages area (bottom-anchored like WhatsApp with static background) ── */}
      <div className="flex-1 relative overflow-hidden bg-[#e5ddd5] dark:bg-background">
        {/* Fixed Stationary Background Wallpaper */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06] invert bg-repeat mix-blend-multiply dark:mix-blend-screen dark:opacity-[0.06] dark:invert-0 z-0"
          style={{
            backgroundImage: "url('/bg-chat-tile-dark.png?v=3')",
            backgroundSize: "840px",
          }}
        />
        {/* Floating animated meme sound Equalizer overlay */}
        {playingMemeSound && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 px-4 py-2 rounded-full bg-zinc-900/95 dark:bg-zinc-800/95 text-white border border-zinc-700/80 shadow-[0_8px_30px_rgb(0,0,0,0.3)] backdrop-blur-md animate-in slide-in-from-top-3 duration-300 leading-none">
            <div className="flex items-center gap-0.5 h-3 shrink-0">
              <div className="w-0.5 bg-emerald-400 rounded-full h-2 animate-[equalizer_0.8s_ease-in-out_infinite_alternate]" />
              <div className="w-0.5 bg-emerald-400 rounded-full h-3 animate-[equalizer_0.6s_ease-in-out_infinite_alternate_0.15s]" />
              <div className="w-0.5 bg-emerald-400 rounded-full h-1.5 animate-[equalizer_0.7s_ease-in-out_infinite_alternate_0.3s]" />
            </div>
            <span className="text-[10px] font-extrabold text-zinc-400 tracking-wider uppercase select-none">Meme:</span>
            <span className="text-xs font-bold text-emerald-400 select-none animate-pulse">{playingMemeSound}</span>
            <style>{`
              @keyframes equalizer {
                from { transform: scaleY(0.35); }
                to { transform: scaleY(1.1); }
              }
            `}</style>
          </div>
        )}
        {/* Absolute Scrollable Container */}
        <div
          ref={scrollRef}
          onClick={() => {
            setShowStickerMenu(false);
            textareaRef.current?.blur();
          }}
          className="absolute inset-0 overflow-y-auto z-10 bg-transparent"
        >
          <div className="min-h-full flex flex-col justify-end relative">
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
                    onStickerClick={handleStickerClick}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Input area ── */}
      <div className="px-3 md:px-6 py-3 bg-sidebar dark:bg-sidebar border-t border-sidebar-border/60">
        <div className="max-w-[640px] mx-auto relative">

          {/* Suggested stickers suggestion row */}
          {suggestions.length > 0 && onSendSticker && (
            <div className="absolute bottom-16 left-0 right-0 bg-card border border-border rounded-2xl shadow-xl p-2.5 z-50 flex flex-col gap-1.5 animate-in fade-in slide-in-from-bottom-2 duration-150">
              <span className="text-[10px] font-bold text-muted-foreground/80 px-1 uppercase tracking-wider">Suggested Stickers</span>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {suggestions.map((st) => (
                  <button
                    key={st.file_id}
                    onClick={() => {
                      onSendSticker(st.file_id, st.rawUrl, replyingTo || undefined);
                      trackRecentSticker(st.file_id, st.rawUrl, st.imageUrl, st.is_video);
                      setReplyingTo(null);
                      onMessageChange("");
                      setTimeout(() => textareaRef.current?.focus(), 50);
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                    className="size-14 shrink-0 p-1 hover:bg-accent rounded-xl transition-all hover:scale-105 active:scale-95 flex items-center justify-center select-none"
                  >
                    {st.is_video ? (
                      <video src={st.imageUrl} autoPlay loop muted playsInline className="w-full h-full object-contain pointer-events-none" />
                    ) : (
                      <img src={st.imageUrl} alt="suggested sticker" className="w-full h-full object-contain pointer-events-none" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}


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
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setReplyingTo(null);
                  setTimeout(() => textareaRef.current?.focus(), 50);
                }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setReplyingTo(null);
                  setTimeout(() => textareaRef.current?.focus(), 50);
                }}
                className="p-1 rounded-full hover:bg-accent shrink-0"
                title="Cancel reply"
              >
                <XIcon className="size-3.5 text-muted-foreground" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2 w-full">
            {/* Unified Input Capsule */}
            <div className="flex-1 rounded-[24px] border border-border/40 bg-background/55 dark:bg-[#1a1a1c]/60 backdrop-blur-md shadow-inner flex items-center px-1.5 py-1 min-h-[44px] relative">

              {/* Sticker Picker Button (Sticker/Keyboard toggle) */}
              {!isRecording && (
                <button
                  type="button"
                  disabled={isSpamLocked}
                  onClick={() => {
                    if (navigator.vibrate) navigator.vibrate(15);
                    if (showStickerMenu) {
                      textareaRef.current?.focus();
                      setTimeout(() => {
                        setShowStickerMenu(false);
                      }, 100);
                    } else {
                      textareaRef.current?.blur();
                      setShowStickerMenu(true);
                    }
                    setShowAttachMenu(false);
                  }}
                  className={cn(
                    "p-2 hover:bg-muted/80 rounded-full shrink-0 text-muted-foreground transition-colors",
                    showStickerMenu && "text-primary bg-primary/10"
                  )}
                  title={showStickerMenu ? "Show Keyboard" : (onSendSticker ? "Sticker Menu" : "Emoji Menu")}
                >
                  {showStickerMenu ? (
                    <Keyboard className="size-5.5" />
                  ) : onSendSticker ? (
                    <Sticker className="size-5.5" />
                  ) : (
                    <Smile className="size-5.5" />
                  )}
                </button>
              )}

              {/* Text Input + Image Preview */}
              <div className="flex-1 flex flex-col justify-center min-w-0 relative">
                {/* Voice recording console overlay */}
                {isRecording && (
                  <div className="flex items-center px-1 flex-1 animate-in fade-in duration-200">
                    {/* Cancel Recording (Trash) */}
                    <button
                      type="button"
                      onClick={cancelRecording}
                      onMouseDown={(e) => e.preventDefault()}
                      className="p-1 hover:bg-destructive/10 text-destructive rounded-full mr-2 transition-colors shrink-0"
                      title="Cancel recording"
                    >
                      <Trash2 className="size-4.5" />
                    </button>

                    {/* Recording pulse and info */}
                    <span className="inline-block size-2 rounded-full bg-red-500 animate-pulse mr-2 shrink-0" />
                    <span className="text-xs font-semibold text-red-500 uppercase tracking-wider mr-2 shrink-0 animate-pulse">Rec</span>
                    <span className="text-[13px] text-muted-foreground flex-1 truncate">Recording voice note…</span>
                    <span className="text-sm tabular-nums text-red-500 font-bold mr-2 shrink-0">
                      {`${Math.floor(recordingMs / 60000)}:${String(Math.floor((recordingMs % 60000) / 1000)).padStart(2, "0")}`}
                    </span>
                  </div>
                )}

                {/* Main Text Input & Image Preview (Retained in DOM via opacity/positioning during recording to prevent keyboard blurs!) */}
                <div className={cn("flex flex-col w-full transition-opacity duration-200", isRecording && "opacity-0 absolute pointer-events-none -z-50 h-0 overflow-hidden")}>
                  {imageUrl && (
                    <div className="px-2 pt-2 pb-1 relative">
                      <div className="relative inline-block">
                        <img src={imageUrl} alt="upload preview" className="h-14 rounded-md border border-border" />
                        <button
                          onClick={() => {
                            if (onImageChange) onImageChange(null);
                            setTimeout(() => textareaRef.current?.focus(), 50);
                          }}
                          onMouseDown={(e) => e.preventDefault()}
                          className="absolute -top-1.5 -right-1.5 bg-destructive text-white rounded-full p-0.5 shadow-md"
                        >
                          <XIcon className="size-3" />
                        </button>
                      </div>
                    </div>
                  )}
                  <Textarea
                    ref={textareaRef}
                    placeholder={isSpamLocked ? "⚠️ Sending disabled. Stop spamming!" : "Type a message"}
                    value={message}
                    disabled={isSpamLocked}
                    onFocus={() => {
                      setShowStickerMenu(false);
                    }}
                    onChange={(e) => {
                      onMessageChange(e.target.value);
                      if (showStickerMenu) setShowStickerMenu(false);
                      e.target.style.height = "auto";
                      e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
                    }}
                    className="min-h-[36px] max-h-[120px] resize-none border-0 bg-transparent px-2.5 py-1.5 text-[15px] placeholder:text-muted-foreground/45 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none focus:ring-0 w-full overflow-y-auto no-scrollbar"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    onPaste={(e) => {
                      const items = e.clipboardData?.items;
                      if (items) {
                        for (let i = 0; i < items.length; i++) {
                          if (items[i].type.indexOf("image") !== -1) {
                            const file = items[i].getAsFile();
                            if (file) {
                              e.preventDefault();
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                if (event.target?.result && typeof event.target.result === "string") {
                                  if (onSendSticker) {
                                    onSendSticker("emoji_kitchen", event.target.result, replyingTo || undefined);
                                  }
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }
                        }
                      }
                    }}
                    style={{ height: "36px" }}
                  />
                </div>
              </div>

              {/* Attachment Button (Paperclip) */}
              {!isRecording && (
                <div className="shrink-0 relative flex items-center pr-1">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    ref={fileInputRef}
                    onChange={(e) => { setShowAttachMenu(false); handleFileChange(e); }}
                  />
                  {showAttachMenu && (
                    <div className="absolute bottom-14 right-0 bg-card border border-border rounded-2xl shadow-xl p-1.5 flex flex-col gap-0.5 z-50 min-w-[130px]">
                      <button
                        onClick={handleCameraCapture}
                        onMouseDown={(e) => e.preventDefault()}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent text-sm text-left transition-colors w-full"
                      >
                        <span className="text-base">📷</span>
                        <span>Camera</span>
                      </button>
                      <button
                        onClick={() => { setShowAttachMenu(false); fileInputRef.current?.click(); }}
                        onMouseDown={(e) => e.preventDefault()}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent text-sm text-left transition-colors w-full"
                      >
                        <span className="text-base">🖼️</span>
                        <span>Gallery</span>
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={isSpamLocked}
                    onClick={() => {
                      setShowAttachMenu(p => !p);
                      setShowStickerMenu(false);
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                    className={cn(
                      "p-2 hover:bg-muted/80 rounded-full text-muted-foreground transition-colors",
                      showAttachMenu && "text-primary bg-primary/10"
                    )}
                    title="Attach file"
                  >
                    <PaperclipIcon className="size-5" />
                  </button>
                </div>
              )}
            </div>

            {/* Floating Action Button (Mic/Send) */}
            <div className="shrink-0">
                {message.trim() || imageUrl || !onVoiceSend ? (
                  <Button
                    size="icon"
                    onClick={handleSend}
                    onMouseDown={(e) => e.preventDefault()}
                    disabled={isSpamLocked || (!message.trim() && !imageUrl)}
                    className="size-11 rounded-full shadow-md bg-primary hover:bg-primary/95 text-primary-foreground transition-all hover:scale-105 active:scale-95 disabled:opacity-50 flex items-center justify-center shrink-0"
                    title="Send message"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={isRecording ? stopRecording : startRecording}
                    onMouseDown={(e) => e.preventDefault()}
                    disabled={isSpamLocked}
                    className={cn(
                      "size-11 rounded-full shadow-md transition-all flex items-center justify-center shrink-0",
                      isRecording
                        ? "border-red-400/60 bg-red-50 dark:bg-red-950/40 text-red-500 hover:bg-red-100"
                        : "border border-border/40 bg-background/55 dark:bg-[#1e2d3b]/60 backdrop-blur-md text-muted-foreground hover:bg-accent"
                    )}
                    title={isRecording ? "Stop recording" : "Record voice"}
                  >
                    {isRecording
                      ? <StopCircleIcon className="size-5 text-red-500 animate-pulse" />
                      : <MicIcon className="size-5 text-muted-foreground" />}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

            {/* ── Unified Emoji & Sticker Picker Menu (Desktop: Upward Popover, Mobile: Bottom Sliding Deck) ── */}
      <div className={cn(
        "w-full border-t border-sidebar-border bg-sidebar p-3 shrink-0 flex flex-col transition-all duration-300 ease-in-out z-40 relative md:absolute md:bottom-20 md:right-6 md:w-[350px] md:h-[350px] md:rounded-2xl md:border md:border-sidebar-border/80 md:shadow-2xl md:bg-sidebar/95 md:backdrop-blur-md md:border-t-0",
        showStickerMenu 
          ? "h-[300px] opacity-100 visible" 
          : "h-0 p-0 opacity-0 invisible overflow-hidden border-t-0 md:h-[350px] md:opacity-0 md:invisible"
      )}>
          {/* Main Tab Switcher as a small, high-end floating pill */}
          <div className="flex justify-center mb-3 shrink-0">
            <div className="inline-flex items-center gap-1 bg-muted/65 p-1 rounded-full border border-border/40">
              <button
                type="button"
                onClick={() => setPickerTab("emojis")}
                className={cn(
                  "px-4 py-1 rounded-full text-xs font-bold transition-all",
                  pickerTab === "emojis"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Emojis
              </button>
              {onSendSticker && (
                <button
                  type="button"
                  onClick={() => setPickerTab("stickers")}
                  className={cn(
                    "px-4 py-1 rounded-full text-xs font-bold transition-all",
                    pickerTab === "stickers"
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Stickers
                </button>
              )}
            </div>
          </div>

          {pickerTab === "emojis" ? (
            /* Emoji Picker Grid with optimized spaces */
            <div className="flex-1 overflow-y-auto grid grid-cols-8 gap-2 no-scrollbar justify-items-center py-1.5 px-0.5">
              {UNIQUE_EMOJIS.map((emo) => (
                <button
                  key={emo}
                  type="button"
                  onClick={() => {
                    onMessageChange(message + emo);
                    textareaRef.current?.focus();
                  }}
                  className="text-2xl hover:scale-125 active:scale-95 transition-transform select-none leading-none flex items-center justify-center p-1 rounded hover:bg-accent"
                >
                  {emo}
                </button>
              ))}
            </div>
          ) : (
            /* Sticker Picker Grid */
            <div className="flex-1 flex flex-col min-h-0">
              {/* Sticker Sets Header (Space-saving categorization using first sticker of pack!) */}
              <div className="flex gap-2 overflow-x-auto pb-2 mb-2 border-b border-sidebar-border/60 no-scrollbar shrink-0">
                {memoizedStickerSets.map((set: StickerSet, idx: number) => {
                  if (set.name === "favorites") {
                    return (
                      <button
                        key={set.name}
                        type="button"
                        onClick={() => {
                          if (navigator.vibrate) navigator.vibrate(12);
                          setActiveSetIndex(idx);
                        }}
                        className={cn(
                          "size-8 rounded-full flex items-center justify-center shrink-0 border transition-all text-xs",
                          activeSetIndex === idx
                            ? "border-amber-500 bg-amber-500/10 text-amber-600 scale-110"
                            : "border-border/60 bg-transparent hover:bg-muted text-muted-foreground"
                        )}
                        title="Recent Stickers"
                      >
                        <Star className={cn("size-4", activeSetIndex === idx ? "text-amber-500 fill-amber-500" : "text-muted-foreground")} />
                      </button>
                    );
                  }

                  const firstSticker = set.stickers[0];
                  if (!firstSticker) return null;

                  return (
                    <button
                      key={set.name}
                      type="button"
                      onClick={() => setActiveSetIndex(idx)}
                      className={cn(
                        "size-8 rounded-full overflow-hidden shrink-0 border p-0.5 transition-all flex items-center justify-center bg-transparent",
                        activeSetIndex === idx
                          ? "border-primary scale-110 bg-primary/5"
                          : "border-border/40 hover:bg-muted"
                      )}
                      title={set.title}
                    >
                      <img 
                        src={firstSticker.imageUrl} 
                        alt={set.title} 
                        className="w-full h-full object-contain pointer-events-none" 
                      />
                    </button>
                  );
                })}
              </div>
              
              {/* Grid of stickers with optimized visual spacing */}
              <div className="flex-1 overflow-y-auto pt-1 grid grid-cols-4 gap-2 no-scrollbar justify-items-center">
                {loadingStickers ? (
                  <div className="col-span-4 flex flex-col items-center justify-center h-full gap-2 py-8">
                    <span className="text-xs text-muted-foreground animate-pulse">Loading packs...</span>
                  </div>
                ) : memoizedStickerSets[activeSetIndex]?.stickers.length > 0 ? (
                  memoizedStickerSets[activeSetIndex].stickers.map((st: Sticker) => (
                    <button
                      key={st.file_id}
                      type="button"
                      onClick={() => {
                        if (onSendSticker) {
                          onSendSticker(st.file_id, st.rawUrl, replyingTo || undefined);
                        }
                        trackRecentSticker(st.file_id, st.rawUrl, st.imageUrl, st.is_video);
                        setReplyingTo(null);
                      }}
                      className="size-16 p-1 hover:bg-accent rounded-lg transition-colors flex items-center justify-center select-none"
                    >
                      {st.is_video ? (
                        <video src={st.imageUrl} autoPlay loop muted playsInline className="w-full h-full object-contain pointer-events-none" />
                      ) : (
                        <img src={st.imageUrl} alt="sticker" className="w-full h-full object-contain pointer-events-none" />
                      )}
                    </button>
                  ))
                ) : (
                  <div className="col-span-4 flex flex-col items-center justify-center h-full text-xs text-muted-foreground py-8 text-center px-4">
                    <span>No stickers found.</span>
                    <span className="text-[11px] mt-1 opacity-70">Register pack via Telegram using:</span>
                    <code className="bg-muted px-1.5 py-0.5 mt-1 rounded text-[10px]">/addss &lt;pack_name&gt;</code>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
    </div>
  );
}
