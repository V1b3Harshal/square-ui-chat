"use client";

import { useRef, useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { XIcon, PaperclipIcon, EyeIcon, EyeOffIcon, MicIcon, StopCircleIcon, Github, Smile, MenuIcon, Sticker, Keyboard, Trash2, Check, Star, Video, Phone, MoreVertical, Bell, BellOff, Ban, UserCheck, UserPlus, UserMinus, Search, Pin, Pencil, Loader2, ArrowLeft, Image as ImageIcon, Camera as CameraIcon, FileText as FileTextIcon, MapPin as MapPinIcon, User as UserIcon, Flame } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChatMessage } from "./chat-message";
import { cn } from "@/lib/utils";
import { AttachmentEditorDialog } from "./attachment-editor-dialog";
import { VideoNoteRecorder } from "./video-note-recorder";

interface ReplyTo {
  id: string;
  content: string;
  sender: "user" | "ai";
  senderName?: string;
}

interface Message {
  payload?: any;
  id: string;
  content: string;
  sender: "user" | "ai";
  timestamp: Date;
  imageUrl?: string;
  audioUrl?: string;
  videoUrl?: string;
  fileUrl?: string;
  type?: string;
  viewOnce?: boolean;
  isOpened?: boolean;
  isDeleted?: boolean;
  isAdminVisibleDeleted?: boolean;
  isAdminVisibleExpired?: boolean;
  replyTo?: ReplyTo;
  reaction?: string | null;
  aiReaction?: string | null;
  isSticker?: boolean;
  stickerEmoji?: string;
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
  onVoiceSend?: (audioBase64: string, mimeType: string, replyTo?: ReplyTo, viewOnce?: boolean, expiresIn?: number) => void;
  onSendMedia?: (fileOrBase64: string | File, type: "image" | "video_note" | "file", caption?: string, viewOnce?: boolean, replyTo?: ReplyTo, expiresIn?: number) => void;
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
  onInitiateCall?: (type: "audio" | "video") => void;
  recipient: any;
  currentUser: any;
  onDeleteChat?: (deleteForBoth: boolean) => void;
  onClearChat?: () => void;
  onViewProfile?: (user: any) => void;
  sessionToken?: string | null;
  conversationId?: string | null;
  
  // Edit & Multi-select callbacks
  onDeleteMessage?: (id: string) => void;
  onCancelUpload?: (id: string) => void;
  onViewMedia?: (id: string) => void;
  galleryReplyMsg?: any;
  onEditInitiated?: (m: Message) => void;
  onForwardInitiated?: (m: Message) => void;
  onSelectInitiated?: (m: Message) => void;
  isMultiSelectMode?: boolean;
  selectedMessageIds?: Set<string>;
  onToggleSelect?: (id: string) => void;
  editingMessage?: Message | null;
  onCancelEdit?: () => void;
  onEditSubmit?: (id: string, newText: string) => void;
  onBulkDelete?: () => void;
  onBulkForward?: () => void;
  onCancelMultiSelect?: () => void;
  isLoading?: boolean;
  shadowUserId?: string;
  initialIsBlocked?: boolean;
  initialIsBlockedByRecipient?: boolean;
  initialIsContact?: boolean;
}

export function ChatConversationView({
  messages,
  message,
  onMessageChange,
  onSend,
  onSendSticker,
  onVoiceSend,
  onSendMedia,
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
  onInitiateCall,
  recipient,
  currentUser,
  onDeleteChat,
  onClearChat,
  onViewProfile,
  sessionToken,
  conversationId,
  onDeleteMessage,
  onCancelUpload,
  onViewMedia,
  galleryReplyMsg,
  onEditInitiated,
  onForwardInitiated,
  onSelectInitiated,
  isMultiSelectMode,
  selectedMessageIds,
  onToggleSelect,
  editingMessage,
  onCancelEdit,
  onEditSubmit,
  onBulkDelete,
  onBulkForward,
  onCancelMultiSelect,
  isLoading,
  shadowUserId,
  initialIsBlocked,
  initialIsBlockedByRecipient,
  initialIsContact
}: ChatConversationViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);  // gallery only (desktop)
  const genericFileInputRef = useRef<HTMLInputElement>(null); // any file
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [showAttachMenu, setShowAttachMenu] = useState(false);

  const [replyingTo, setReplyingTo] = useState<ReplyTo | null>(null);
  
  // Persisted block/mute/contacts states
  const [isMuted, setIsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(initialIsBlocked || false);
  const [isBlockedByRecipient, setIsBlockedByRecipient] = useState(initialIsBlockedByRecipient || false);
  const [isContact, setIsContact] = useState(initialIsContact || false);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteForBothChecked, setDeleteForBothChecked] = useState(false);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [deleteChatOnBlock, setDeleteChatOnBlock] = useState(false);

  // Sync state if initial relationship props change
  useEffect(() => {
    if (initialIsBlocked !== undefined) setIsBlocked(initialIsBlocked);
    if (initialIsBlockedByRecipient !== undefined) setIsBlockedByRecipient(initialIsBlockedByRecipient);
    if (initialIsContact !== undefined) setIsContact(initialIsContact);
  }, [initialIsBlocked, initialIsBlockedByRecipient, initialIsContact]);

  // Determine if disappearing mode should be default ON for this conversation
  const getDisappearingDefault = useCallback(() => {
    if (!currentUser?.bio) return false;
    const parts = currentUser.bio.split("|||privacy:");
    if (parts.length >= 2) {
      try {
        const parsed = JSON.parse(parts[1]);
        return parsed.disappearingDefault === "view_once";
      } catch {
        return false;
      }
    }
    return false;
  }, [currentUser?.bio]);

  const [disappearingMode, setDisappearingMode] = useState<boolean>(() => {
    if (typeof window !== "undefined" && conversationId) {
      const cached = localStorage.getItem(`disappearing_mode_${conversationId}`);
      if (cached !== null) {
        return cached === "true";
      }
    }
    return false;
  });

  // Load and keep disappearing state synced when conversationId changes or currentUser.bio updates
  useEffect(() => {
    if (conversationId) {
      const cached = localStorage.getItem(`disappearing_mode_${conversationId}`);
      if (cached !== null) {
        setDisappearingMode(cached === "true");
      } else {
        setDisappearingMode(getDisappearingDefault());
      }
    }
  }, [conversationId, currentUser?.bio, getDisappearingDefault]);

  const toggleDisappearingMode = () => {
    const nextVal = !disappearingMode;
    setDisappearingMode(nextVal);
    if (conversationId) {
      localStorage.setItem(`disappearing_mode_${conversationId}`, String(nextVal));
    }
  };

  // Sync reply from fullscreen media gallery
  useEffect(() => {
    if (galleryReplyMsg) {
      setReplyingTo({
        id: galleryReplyMsg.id,
        content: galleryReplyMsg.content || (galleryReplyMsg.videoUrl ? "Video" : "Photo"),
        sender: galleryReplyMsg.sender,
        senderName: galleryReplyMsg.sender === "user" ? "You" : recipient.name
      });
    }
  }, [galleryReplyMsg, recipient.name]);
  
  // Telegram-style pinned chat, search query, drafts, pinned messages states
  const [isPinned, setIsPinned] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [messageSearchQuery, setMessageSearchQuery] = useState("");
  const [pinnedMessageId, setPinnedMessageId] = useState<string | null>(null);

  // Synchronize contacts and blocks lists from DB
  const loadRelationStates = async () => {
    if (!recipient?.id || !sessionToken) return;
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      // 1. Fetch Blocks
      const blockRes = await fetch("/api/blocks", { headers });
      if (blockRes.ok) {
        const blockData = await blockRes.json();
        setIsBlocked((blockData.blockedIds || []).includes(recipient.id));
        setIsBlockedByRecipient((blockData.blockerIds || []).includes(recipient.id));
      }
      
      // 2. Fetch Contacts
      const contactRes = await fetch("/api/contacts", { headers });
      if (contactRes.ok) {
        const contactData = await contactRes.json();
        setIsContact(contactData.some((u: any) => u.id === recipient.id));
      }
    } catch (e) {
      console.error("Failed to load relation states:", e);
    }
  };

  useEffect(() => {
    loadRelationStates();
    
    const handleRelationUpdate = () => {
      loadRelationStates();
    };

    window.addEventListener("hprime:contacts_changed", handleRelationUpdate);
    window.addEventListener("hprime:blocks_changed", handleRelationUpdate);

    // Load Mute
    if (recipient?.id) {
      try {
        const mutedKey = 'muted_users';
        const mutedStr = localStorage.getItem(mutedKey);
        const mutedList = mutedStr ? JSON.parse(mutedStr) : [];
        setIsMuted(mutedList.includes(recipient.id));
      } catch (e) {
        console.error(e);
      }
    }

    // Load Pinned Status of this conversation
    if (currentUser?.id && conversationId) {
      try {
        const pinnedKey = `pinned_chats_${currentUser.id}`;
        const pinnedStr = localStorage.getItem(pinnedKey);
        const pinnedList = pinnedStr ? JSON.parse(pinnedStr) : [];
        setIsPinned(pinnedList.includes(conversationId));
      } catch {}
    }

    return () => {
      window.removeEventListener("hprime:contacts_changed", handleRelationUpdate);
      window.removeEventListener("hprime:blocks_changed", handleRelationUpdate);
    };
  }, [recipient?.id, sessionToken, conversationId, currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id || !recipient?.id) return;

    const currentUserId = shadowUserId || currentUser.id;
    const channel = supabase
      .channel(`blocks-sync-${conversationId || 'none'}-${Math.random().toString(36).substring(2, 9)}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_blocks"
        },
        (payload) => {
          const block = payload.new as any || payload.old as any;
          if (block && (
            (block.blocker_id === currentUserId && block.blocked_id === recipient.id) ||
            (block.blocker_id === recipient.id && block.blocked_id === currentUserId)
          )) {
            loadRelationStates();
            window.dispatchEvent(new Event("hprime:blocks_changed"));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [recipient?.id, currentUser?.id, conversationId, shadowUserId]);

  const handleToggleMute = () => {
    try {
      const mutedKey = 'muted_users';
      const mutedStr = localStorage.getItem(mutedKey);
      const mutedList = mutedStr ? JSON.parse(mutedStr) : [];
      let updatedList = [];
      if (isMuted) {
        updatedList = mutedList.filter((id: string) => id !== recipient.id);
        setIsMuted(false);
      } else {
        updatedList = [...mutedList, recipient.id];
        setIsMuted(true);
      }
      localStorage.setItem(mutedKey, JSON.stringify(updatedList));
      setShowActionMenu(false);
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleBlock = async () => {
    if (!recipient?.id || !sessionToken) return;
    if (isBlocked) {
      // Unblocking: run immediately
      await performBlockToggle(false);
    } else {
      // Blocking: show confirmation modal
      setShowActionMenu(false);
      setShowBlockConfirm(true);
    }
  };

  const performBlockToggle = async (deleteHistory: boolean) => {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      if (deleteHistory && conversationId) {
        await fetch(`/api/chat/conversations?conversationId=${conversationId}&deleteForBoth=true`, {
          method: "DELETE",
          headers
        });
        window.dispatchEvent(new Event("ghost:messages_changed"));
        if (onDeleteChat) {
          onDeleteChat(true);
        }
      }

      const res = await fetch("/api/blocks", {
        method: "POST",
        headers,
        body: JSON.stringify({ targetId: recipient.id })
      });
      if (res.ok) {
        const data = await res.json();
        setIsBlocked(data.blocked);
        window.dispatchEvent(new Event("hprime:blocks_changed"));
      }
    } catch (e) {
      console.error("Toggle block failed:", e);
    } finally {
      setShowBlockConfirm(false);
      setDeleteChatOnBlock(false);
    }
  };

  const handleToggleContact = async () => {
    if (!recipient?.id || !sessionToken) return;
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      if (isContact) {
        const res = await fetch(`/api/contacts?contactId=${recipient.id}`, {
          method: "DELETE",
          headers
        });
        if (res.ok) {
          setIsContact(false);
          window.dispatchEvent(new Event("hprime:contacts_changed"));
        }
      } else {
        const res = await fetch("/api/contacts", {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ contactId: recipient.id })
        });
        if (res.ok) {
          setIsContact(true);
          window.dispatchEvent(new Event("hprime:contacts_changed"));
        }
      }
      setShowActionMenu(false);
    } catch (e) {
      console.error("Toggle contact failed:", e);
    }
  };

  const handleTogglePin = () => {
    if (!conversationId || !currentUser?.id) return;
    try {
      const pinnedKey = `pinned_chats_${currentUser.id}`;
      const pinnedStr = localStorage.getItem(pinnedKey);
      const pinnedList = pinnedStr ? JSON.parse(pinnedStr) : [];
      let updatedList = [];
      if (isPinned) {
        updatedList = pinnedList.filter((id: string) => id !== conversationId);
        setIsPinned(false);
      } else {
        updatedList = [...pinnedList, conversationId];
        setIsPinned(true);
      }
      localStorage.setItem(pinnedKey, JSON.stringify(updatedList));
      setShowActionMenu(false);
      window.dispatchEvent(new Event("ghost:pinned_chats_changed"));
    } catch (e) {
      console.error(e);
    }
  };

  const saveDraft = (text: string) => {
    if (!conversationId || !currentUser?.id) return;
    try {
      const draftsKey = `drafts_${currentUser.id}`;
      const draftsStr = localStorage.getItem(draftsKey);
      const draftsObj = draftsStr ? JSON.parse(draftsStr) : {};
      if (text.trim() === "") {
        delete draftsObj[conversationId];
      } else {
        draftsObj[conversationId] = text;
      }
      localStorage.setItem(draftsKey, JSON.stringify(draftsObj));
      window.dispatchEvent(new Event("ghost:drafts_changed"));
    } catch (e) {
      console.error("Save draft failed:", e);
    }
  };

  // Load draft text on room load & set listener for pinned message
  useEffect(() => {
    if (!conversationId || !currentUser?.id) return;
    try {
      const draftsKey = `drafts_${currentUser.id}`;
      const draftsStr = localStorage.getItem(draftsKey);
      const draftsObj = draftsStr ? JSON.parse(draftsStr) : {};
      const activeDraft = draftsObj[conversationId] || "";
      onMessageChange(activeDraft);
    } catch {}
    // Reset search box when switching chats
    setShowSearch(false);
    setMessageSearchQuery("");
  }, [conversationId, currentUser?.id]);

  const loadPinnedMessage = async () => {
    if (!conversationId || !sessionToken) return;
    try {
      const res = await fetch(`/api/chat/conversations?conversationId=${conversationId}`, {
        headers: { Authorization: `Bearer ${sessionToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPinnedMessageId(data.pinnedMessageId || null);
      }
    } catch (e) {
      console.error("Failed to load pinned message ID:", e);
    }
  };

  useEffect(() => {
    loadPinnedMessage();

    if (!conversationId) return;

    // Realtime listener for pinned message changes on the conversation row
    const channel = supabase
      .channel(`chat-conversation-pinned-${conversationId}-${Math.random().toString(36).substring(2, 9)}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "conversations",
          filter: `id=eq.${conversationId}`
        },
        (payload: any) => {
          setPinnedMessageId(payload.new.pinned_message_id || null);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, sessionToken]);

  const handlePinMessage = async (msg: any) => {
    if (!conversationId || !sessionToken) return;
    try {
      const res = await fetch("/api/chat/conversations/pin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify({ conversationId, messageId: msg.id })
      });
      if (res.ok) {
        setPinnedMessageId(msg.id);
      }
    } catch (e) {
      console.error("Failed to pin message:", e);
    }
  };

  const handleUnpinMessage = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent scroll to message trigger
    if (!conversationId || !sessionToken) return;
    try {
      const res = await fetch(`/api/chat/conversations/pin?conversationId=${conversationId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${sessionToken}` }
      });
      if (res.ok) {
        setPinnedMessageId(null);
      }
    } catch (e) {
      console.error("Failed to unpin message:", e);
    }
  };
  const [privacyMode, setPrivacyMode] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [showEnded, setShowEnded] = useState(false);
  const [statusTimeLeft, setStatusTimeLeft] = useState<string>("");
  const isSpamLocked = statusInfo !== null && statusTimeLeft !== "" && statusMsgCount >= 10;

  // Sticker pack states
  const [showStickerMenu, setShowStickerMenu] = useState(false);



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



  // Auto-focus input on mount to keep keyboard open during transitions
  useEffect(() => {
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 50);
  }, []);





  // ── Voice recording state ──
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMs, setRecordingMs] = useState(0);

  // ── Audio Preview States ──
  const [recordingBlob, setRecordingBlob] = useState<Blob | null>(null);
  const [recordingMimeType, setRecordingMimeType] = useState<string>("");
  const [recordingAudioUrl, setRecordingAudioUrl] = useState<string | null>(null);
  const [isRecordLocked, setIsRecordLocked] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [voiceExpirationMode, setVoiceExpirationMode] = useState<"normal" | "view_once" | "5s" | "10s">("normal");
  
  useEffect(() => {
    setVoiceExpirationMode(disappearingMode ? "view_once" : "normal");
  }, [disappearingMode]);

  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);

  // ── Dual mode live recording & drawer states ──
  const [recordingMode, setRecordingMode] = useState<"voice" | "video">("voice");
  const [isAttachDrawerOpen, setIsAttachDrawerOpen] = useState(false);
  const [editorFiles, setEditorFiles] = useState<(File | string)[]>([]);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isVideoRecorderOpen, setIsVideoRecorderOpen] = useState(false);

  // Share Geolocation as Maps link
  const handleShareLocation = () => {
    setIsAttachDrawerOpen(false);
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const mapsLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
        onSend(`📍 Shared Location: ${mapsLink}`);
      },
      () => {
        alert("Unable to retrieve your location.");
      }
    );
  };

  // Share user's own profile info as contact card
  const handleShareContact = () => {
    setIsAttachDrawerOpen(false);
    if (currentUser) {
      const contactText = `👤 Contact Info:\nName: ${currentUser.username}\nRole: ${currentUser.role || "user"}`;
      onSend(contactText);
    }
  };

  // Send edited images/videos/files with caption & optional custom timer in batch
  const handleSendEditedMediaBatch = (items: { finalData: string | File, caption: string, viewOnce: boolean, expiresIn?: number, isGenericFile?: boolean, isVideo?: boolean, videoTrimRange?: [number, number], videoQuality?: string }[]) => {
    setIsEditorOpen(false);
    setEditorFiles([]);
    if (onSendMedia) {
      items.forEach(item => {
        if (item.isGenericFile) {
          // Send as document/file
          onSendMedia(item.finalData, "file", item.caption, item.viewOnce, replyingTo || undefined, item.expiresIn);
        } else {
          // If video trims are passed, we would handle frontend encoding here. 
          // For now, we just pass the original/trimmed raw video to the backend.
          const isVideo = item.isVideo || (typeof item.finalData === 'string' && (item.finalData.startsWith("data:video/") || item.finalData.includes(".mp4") || item.finalData.includes(".webm")));
          // TODO: Attach trim info to payload if needed for processing
          onSendMedia(item.finalData, isVideo ? "video_note" : "image", item.caption, item.viewOnce, replyingTo || undefined, item.expiresIn);
        }
      });
      setReplyingTo(null);
    }
  };

  // Send video note with optional custom timer
  const handleSendVideoNote = (videoBlob: Blob, viewOnce: boolean, expiresIn?: number) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      if (onSendMedia) {
        onSendMedia(base64, "video_note", undefined, viewOnce, replyingTo || undefined, expiresIn);
        setReplyingTo(null);
      }
    };
    reader.readAsDataURL(videoBlob);
  };

  // Audio Preview control helpers
  const handleTogglePreviewPlay = () => {
    if (!audioPreviewRef.current) return;
    if (isPlayingPreview) {
      audioPreviewRef.current.pause();
      setIsPlayingPreview(false);
    } else {
      audioPreviewRef.current.play();
      setIsPlayingPreview(true);
    }
  };

  const handleSendVoiceNote = () => {
    if (!recordingBlob || !onVoiceSend) return;
    const viewOnce = voiceExpirationMode !== "normal";
    let expiresIn: number | undefined = undefined;
    if (voiceExpirationMode === "5s") expiresIn = 5;
    else if (voiceExpirationMode === "10s") expiresIn = 10;

    const reader = new FileReader();
    reader.onload = () => {
      const b64 = (reader.result as string).split(",")[1];
      if (b64) {
        onVoiceSend(b64, recordingMimeType, replyingTo || undefined, viewOnce, expiresIn);
      }
      setReplyingTo(null);
      handleDiscardVoiceNote();
    };
    reader.readAsDataURL(recordingBlob);
  };

  const handleDiscardVoiceNote = () => {
    if (recordingAudioUrl) {
      URL.revokeObjectURL(recordingAudioUrl);
    }
    setRecordingBlob(null);
    setRecordingAudioUrl(null);
    setIsPlayingPreview(false);
    setVoiceExpirationMode("normal");
  };



  // Recording gesture controls (drag up to lock, release to preview)
  const pressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isHoldingRef = useRef(false);
  const startYRef = useRef<number | null>(null);

  const handleRecordMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    isHoldingRef.current = false;
    const clientY = "touches" in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    startYRef.current = clientY;

    pressTimerRef.current = setTimeout(() => {
      isHoldingRef.current = true;
      if (recordingMode === "voice") {
        startRecording();
      } else {
        setIsVideoRecorderOpen(true);
      }
    }, 250);
  };

  const handleRecordMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isHoldingRef.current || !isRecording || isRecordLocked) return;
    const clientY = "touches" in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    if (startYRef.current !== null && startYRef.current - clientY > 50) {
      // Slid up by more than 50px -> Lock!
      setIsRecordLocked(true);
      if (navigator.vibrate) navigator.vibrate(20);
    }
  };

  const handleRecordMouseUp = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    startYRef.current = null;

    if (!isHoldingRef.current) {
      // Tap to toggle mode between voice / video_note
      setRecordingMode((prev) => (prev === "voice" ? "video" : "voice"));
    } else {
      if (recordingMode === "voice" && !isRecordLocked) {
        stopRecording();
      }
    }
  };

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
      setIsRecordLocked(false);
      handleDiscardVoiceNote(); // Clean up previous
      
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (shouldCancelVoiceRef.current) {
          shouldCancelVoiceRef.current = false;
          return;
        }
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setRecordingBlob(blob);
        setRecordingMimeType(mimeType);
        setRecordingAudioUrl(URL.createObjectURL(blob));
      };

      mr.start(100);
      mediaRecorderRef.current = mr;
      setIsRecording(true);
      setRecordingMs(0);

      // 60-second voice note limit to save CDN bandwidth
      recordTimerRef.current = setInterval(() => {
        setRecordingMs((p) => {
          if (p >= 59900) {
            mr.stop();
            if (recordTimerRef.current) clearInterval(recordTimerRef.current);
            setIsRecording(false);
            return 60000;
          }
          return p + 100;
        });
      }, 100);
    } catch {
      alert("Microphone permission denied.");
    }
  }, [onVoiceSend, replyingTo]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setIsRecordLocked(false);
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  }, []);

  const cancelRecording = useCallback(() => {
    shouldCancelVoiceRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setIsRecordLocked(false);
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    setRecordingMs(0);
  }, []);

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

  // Synchronize textarea height automatically based on message contents (Telegram way)
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      // Compute the exact scroll height to fit the text perfectly, minimum 36px to match standard pill row height
      textareaRef.current.style.height = `${Math.max(textareaRef.current.scrollHeight, 36)}px`;
      // Cap height to max 120px
      if (textareaRef.current.scrollHeight > 120) {
        textareaRef.current.style.height = "120px";
      }
    }
  }, [message]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length > 0) {
      setEditorFiles(fileList);
      setIsEditorOpen(true);
    }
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
      content: msg.content || (msg.imageUrl ? "[Photo]" : (msg.audioUrl ? "[Voice Note]" : "")),
      sender: msg.sender,
      senderName: msg.sender === "user" ? "You" : recipient.name,
    });
    textareaRef.current?.focus();
  };

  const handleSend = () => {
    if (!message.trim() && !imageUrl) return;
    if (navigator.vibrate) navigator.vibrate(30);
    onSend(message, replyingTo || undefined);
    onMessageChange("");
    saveDraft(""); // Clear draft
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
      const bubble = el.querySelector(".message-bubble");
      if (bubble) {
        // Flash background instantly on scroll target
        bubble.classList.add("!bg-[#bce0fc]/70", "dark:!bg-[#2b5278]/80", "duration-[0ms]");
        setTimeout(() => {
          // Transition back to default style slowly over 1 second (Telegram way)
          bubble.classList.remove("duration-[0ms]");
          bubble.classList.add("duration-[1000ms]");
          bubble.classList.remove("!bg-[#bce0fc]/70", "dark:!bg-[#2b5278]/80");
          setTimeout(() => {
            bubble.classList.remove("duration-[1000ms]");
          }, 1000);
        }, 200);
      }
    }
  };

  const handleStickerClick = (imgUrl: string) => {
    setShowStickerMenu(true);
  };

  const setMessageRef = (id: string, el: HTMLDivElement | null) => {
    if (el) {
      messageRefs.current.set(id, el);
    }
  };

  const singleEmojiInput = isSingleEmoji(message) ? message.trim() : "";
  const suggestions: any[] = [];

  return (
    <div className="flex h-full flex-col relative overflow-hidden">
      {/* ── Flat Header Bar ── */}
      <div className="flex flex-col w-full border-b border-border/20 bg-background dark:bg-card z-30 shrink-0">
        <div className="flex items-center justify-between w-full px-3 py-2">
          {/* Recipient Profile Info */}
          <div className="flex-grow-0 flex-shrink flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={onReset}
              className="md:hidden size-8 rounded-full hover:bg-secondary/40 flex items-center justify-center shrink-0 mr-0.5"
              title="Back to chats"
            >
              <ArrowLeft className="size-5 text-foreground" />
            </Button>

            <div 
              onClick={() => {
                if (window.innerWidth < 768 && !isBlockedByRecipient) {
                  onViewProfile?.(recipient);
                }
              }}
              className={cn(
                "flex items-center gap-2 min-w-0 flex-1 transition-opacity",
                (window.innerWidth >= 768 || isBlockedByRecipient) ? "cursor-default hover:opacity-100" : "cursor-pointer hover:opacity-85"
              )}
            >
              {recipient.pfpUrl && !isBlockedByRecipient ? (
                <Avatar className="size-9 border border-border shrink-0">
                  <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
                  <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm uppercase">
                    {recipient.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              ) : null}

              <div className="flex flex-col min-w-0 text-left">
                <div className="flex items-center gap-0.5">
                  <span className="font-bold text-[14px] text-foreground truncate leading-tight">{recipient.name}</span>
                </div>
                <span className={cn("text-[11px] truncate leading-tight", 
                  (adminLastSeen && Date.now() - adminLastSeen < 30000 && !isBlockedByRecipient) 
                    ? "text-sky-500 dark:text-sky-400 font-medium" 
                    : "text-muted-foreground"
                )}>
                  {isBlockedByRecipient
                    ? "last seen recently"
                    : (adminLastSeen && Date.now() - adminLastSeen < 30000)
                    ? "online"
                    : adminLastSeen
                    ? `last seen ${formatLastSeen(adminLastSeen)}`
                    : "last seen recently"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {timeLeft !== null && timeLeft > 0 && (
              <div className="text-xs font-mono px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 border border-amber-500/20 font-bold shrink-0">
                ⏱ {formatTime(timeLeft)}
              </div>
            )}

            {onInitiateCall && !isBlockedByRecipient && !isBlocked && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onInitiateCall("audio")}
                  className="hidden md:inline-flex size-9 rounded-full bg-secondary/50 hover:bg-emerald-500/10 hover:text-emerald-500 text-muted-foreground transition-all duration-200"
                  title="Voice call"
                >
                  <Phone className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onInitiateCall("video")}
                  className="hidden md:inline-flex size-9 rounded-full bg-secondary/50 hover:bg-emerald-500/10 hover:text-emerald-500 text-muted-foreground transition-all duration-200"
                  title="Video call"
                >
                  <Video className="size-4" />
                </Button>
              </>
            )}

            {/* Disappearing Mode Room Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleDisappearingMode}
              className={cn(
                "hidden md:inline-flex size-9 rounded-full bg-secondary/50 transition-all",
                disappearingMode ? "bg-amber-500/10 text-amber-500 hover:bg-amber-500/20" : "hover:bg-secondary text-muted-foreground"
              )}
              title={disappearingMode ? "Disappearing Mode: Active (View once)" : "Disappearing Mode: Off"}
            >
              <Flame className={cn("size-4", disappearingMode ? "fill-amber-500 animate-pulse text-amber-500" : "text-muted-foreground")} />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setPrivacyMode(!privacyMode)}
              className={cn("hidden md:inline-flex size-9 rounded-full bg-secondary/50", privacyMode && "bg-primary/10 text-primary")}
              title={privacyMode ? "Show all messages" : "Hide older messages"}
            >
              {privacyMode ? (
                <EyeOffIcon className="size-4 text-muted-foreground" />
              ) : (
                <EyeIcon className="size-4 text-muted-foreground" />
              )}
            </Button>

            {/* Close Conversation Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={onReset}
              className="hidden md:inline-flex size-9 rounded-full border border-border/50 bg-secondary/50 hover:bg-destructive/10 hover:text-destructive transition-colors shrink-0"
              title="Close conversation"
            >
              <XIcon className="size-4 text-muted-foreground" />
            </Button>

            {/* Search Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setShowSearch((prev) => !prev);
                setMessageSearchQuery("");
              }}
              className={cn(
                "hidden md:inline-flex size-9 rounded-full transition-all duration-200",
                showSearch ? "bg-primary/10 text-primary" : "bg-secondary/50 hover:bg-secondary text-muted-foreground"
              )}
              title="Search messages"
            >
              <Search className="size-4" />
            </Button>

            {/* More Actions Dropdown */}
            <div className="relative shrink-0 flex items-center">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowActionMenu((prev) => !prev)}
                className="size-9 rounded-full bg-secondary/50 hover:bg-secondary text-muted-foreground transition-all duration-200"
                title="More options"
              >
                <MoreVertical className="size-4" />
              </Button>

              {showActionMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-40 bg-transparent" 
                    onClick={() => setShowActionMenu(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl border border-border/20 bg-popover/90 dark:bg-popover/95 backdrop-blur-md p-1.5 shadow-xl z-50 animate-in fade-in slide-in-from-top-1 duration-155">
                    {/* Pin/Unpin Chat Toggle */}
                    {conversationId && (
                      <button
                        onClick={handleTogglePin}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-secondary rounded-lg text-left transition-colors"
                      >
                        <Pin className="size-3.5 text-primary shrink-0" />
                        {isPinned ? "Unpin Chat" : "Pin Chat"}
                      </button>
                    )}

                    {/* Contact Toggle */}
                    <button
                      onClick={handleToggleContact}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-secondary rounded-lg text-left transition-colors"
                    >
                      {isContact ? (
                        <>
                          <UserMinus className="size-3.5 text-destructive shrink-0" />
                          Remove Contact
                        </>
                      ) : (
                        <>
                          <UserPlus className="size-3.5 text-emerald-500 shrink-0" />
                          Add Contact
                        </>
                      )}
                    </button>

                    {/* Mute Toggle */}
                    <button
                      onClick={handleToggleMute}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-secondary rounded-lg text-left transition-colors"
                    >
                      {isMuted ? (
                        <>
                          <BellOff className="size-3.5 text-amber-500 shrink-0" />
                          Unmute
                        </>
                      ) : (
                        <>
                          <Bell className="size-3.5 text-muted-foreground shrink-0" />
                          Mute
                        </>
                      )}
                    </button>

                    {/* Block Toggle */}
                    <button
                      onClick={handleToggleBlock}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-secondary rounded-lg text-left transition-colors"
                    >
                      {isBlocked ? (
                        <>
                          <UserCheck className="size-3.5 text-emerald-500 shrink-0" />
                          Unblock
                        </>
                      ) : (
                        <>
                          <Ban className="size-3.5 text-destructive shrink-0" />
                          Block
                        </>
                      )}
                    </button>

                    <div className="h-px bg-border/40 my-1" />

                    {/* Clear Chat History */}
                    {onClearChat && (
                      <button
                        onClick={() => {
                          setShowActionMenu(false);
                          onClearChat();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-lg text-left transition-colors"
                      >
                        <Trash2 className="size-3.5 shrink-0" />
                        Clear History
                      </button>
                    )}

                    {/* Delete Chat */}
                    <button
                      onClick={() => {
                        setShowActionMenu(false);
                        setShowDeleteModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-lg text-left transition-colors"
                    >
                      <Trash2 className="size-3.5 shrink-0" />
                      Delete Chat
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Search input bar */}
        {showSearch && (
          <div className="px-3 pb-2 pt-0.5 border-t border-border/10 flex items-center gap-2 animate-in slide-in-from-top-1 duration-150">
            <Search className="size-3.5 text-muted-foreground shrink-0" />
            <input
              type="text"
              placeholder="Search messages..."
              value={messageSearchQuery}
              onChange={(e) => setMessageSearchQuery(e.target.value)}
              className="flex-grow bg-transparent border-0 outline-none text-xs text-foreground placeholder:text-muted-foreground"
              autoFocus
            />
            {messageSearchQuery && (
              <button
                onClick={() => setMessageSearchQuery("")}
                className="text-[10px] text-muted-foreground hover:text-foreground font-bold"
              >
                Clear
              </button>
            )}
            <button
              onClick={() => {
                setShowSearch(false);
                setMessageSearchQuery("");
              }}
              className="text-[10px] text-primary hover:underline font-bold"
            >
              Close
            </button>
          </div>
        )}
      </div>

      {/* ── Banners Container ── */}
      <div className="flex flex-col gap-1.5 px-2 z-20 shrink-0">
        {/* Pinned Message Banner */}
        {pinnedMessageId && (
          (() => {
            const pinnedMsg = messages.find((m) => m.id === pinnedMessageId);
            const isPinnedDeleted = !pinnedMsg || pinnedMsg.isDeleted || pinnedMsg.isAdminVisibleDeleted;
            return (
              <div
                onClick={() => !isPinnedDeleted && handleScrollToMessage(pinnedMessageId)}
                className={cn(
                  "mx-0 px-4 py-1.5 border-b border-border/20 bg-background/65 dark:bg-card/65 backdrop-blur-md flex items-center justify-between text-xs select-none animate-in slide-in-from-top-2 duration-200 shrink-0 w-full",
                  !isPinnedDeleted && "cursor-pointer"
                )}
              >
                <div className="flex items-center min-w-0 flex-1">
                  <div className={cn(
                    "border-l-[2.5px] pl-2.5 min-w-0 text-left flex-1 py-0.5",
                    isPinnedDeleted 
                      ? "border-l-zinc-400 dark:border-l-zinc-650 opacity-60" 
                      : "border-l-[#2481cc] dark:border-l-[#2b5278]"
                  )}>
                    <p className={cn(
                      "text-[10px] font-bold leading-tight uppercase tracking-wide",
                      isPinnedDeleted 
                        ? "text-muted-foreground" 
                        : "text-[#2481cc] dark:text-sky-400"
                    )}>
                      Pinned Message
                    </p>
                    <p className={cn(
                      "text-[11px] truncate leading-normal mt-0.5 max-w-[250px] sm:max-w-[500px]",
                      isPinnedDeleted 
                        ? "text-muted-foreground italic flex items-center gap-1" 
                        : "text-muted-foreground"
                    )}>
                      {isPinnedDeleted ? (
                        <>
                          <span>👻</span>
                          <span>Deleted message</span>
                        </>
                      ) : (
                        pinnedMsg!.content || (pinnedMsg!.imageUrl ? "🖼 Photo" : (pinnedMsg!.audioUrl ? "🎵 Voice Note" : "📎 Attachment"))
                      )}
                    </p>
                  </div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); handleUnpinMessage(e); }}
                  className="p-1 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-all shrink-0 ml-2"
                  title="Unpin message"
                >
                  <XIcon className="size-3.5" />
                </button>
              </div>
            );
          })()
        )}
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
          <div className="text-[10px] bg-amber-500/20 text-amber-600 dark:text-amber-400 px-2.5 py-0.5 rounded-md font-bold">
            {statusMsgCount}/10 Msg
          </div>
        </div>
      )}

      {/* ── Chat Content Wrapper (wallpaper spans behind messages and input pill) ── */}
      <div className="flex-1 flex flex-col relative overflow-hidden bg-[#efeae2] dark:bg-background">
        {/* Fixed Stationary Background Wallpaper */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.08] bg-repeat mix-blend-multiply dark:opacity-[0.08] dark:invert z-0"
          style={{
            backgroundImage: "url('/bg-chat-tile-dark.png?v=3')",
            backgroundSize: "360px",
          }}
        />

        {/* Scrollable Messages viewport container */}
        <div className="flex-grow flex-1 relative overflow-hidden bg-transparent">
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
            <div className="max-w-[640px] w-full mx-auto px-3 md:px-6 py-4">
              {(() => {
                if (isLoading && messages.length === 0) {
                  return (
                    <div className="space-y-4 py-4 animate-pulse select-none pointer-events-none w-full">
                      {/* Left bubble skeleton (Incoming) */}
                      <div className="flex justify-start w-full">
                        <div className="flex flex-col max-w-[72%] md:max-w-[65%] w-full gap-1">
                          <div className="h-10 bg-muted dark:bg-zinc-800/60 rounded-2xl rounded-tl-none w-[180px] sm:w-[240px]" />
                        </div>
                      </div>

                      {/* Right bubble skeleton (Outgoing) */}
                      <div className="flex justify-end w-full">
                        <div className="flex flex-col max-w-[72%] md:max-w-[65%] w-full gap-1 items-end">
                          <div className="h-10 bg-primary/15 dark:bg-primary/10 rounded-2xl rounded-tr-none w-[140px] sm:w-[180px]" />
                        </div>
                      </div>

                      {/* Left bubble skeleton short (Incoming) */}
                      <div className="flex justify-start w-full">
                        <div className="flex flex-col max-w-[72%] md:max-w-[65%] w-full gap-1">
                          <div className="h-10 bg-muted dark:bg-zinc-800/60 rounded-2xl rounded-tl-none w-[120px] sm:w-[160px]" />
                        </div>
                      </div>

                      {/* Right bubble skeleton short (Outgoing) */}
                      <div className="flex justify-end w-full">
                        <div className="flex flex-col max-w-[72%] md:max-w-[65%] w-full gap-1 items-end">
                          <div className="h-10 bg-primary/15 dark:bg-primary/10 rounded-2xl rounded-tr-none w-[200px] sm:w-[260px]" />
                        </div>
                      </div>

                      {/* Left bubble skeleton tall (Incoming) */}
                      <div className="flex justify-start w-full">
                        <div className="flex flex-col max-w-[72%] md:max-w-[65%] w-full gap-1">
                          <div className="h-16 bg-muted dark:bg-zinc-800/60 rounded-2xl rounded-tl-none w-[220px] sm:w-[300px]" />
                        </div>
                      </div>
                    </div>
                  );
                }

                const filtered = messages.filter((m) =>
                  !messageSearchQuery.trim() ||
                  (m.content && m.content.toLowerCase().includes(messageSearchQuery.toLowerCase()))
                );

                if (filtered.length === 0 && messageSearchQuery.trim() !== "") {
                  return (
                    <div className="text-center py-12 text-xs text-muted-foreground italic">
                      No matching messages found.
                    </div>
                  );
                }

                const elements: React.ReactNode[] = [];
                let lastDateStr = "";

                filtered.forEach((msg, index) => {
                  const date = new Date(msg.timestamp);
                  const dateStr = date.toLocaleDateString([], { month: "long", day: "numeric" });
                  
                  if (dateStr !== lastDateStr) {
                    lastDateStr = dateStr;
                    elements.push(
                      <div key={`date-${msg.id}`} className="flex justify-center my-4 select-none pointer-events-none">
                        <span className="text-[10.5px] font-bold bg-card/75 dark:bg-zinc-900/75 border border-border/40 text-muted-foreground px-3 py-1 rounded-lg shadow-2xs backdrop-blur-md tracking-wider uppercase">
                          {dateStr}
                        </span>
                      </div>
                    );
                  }

                  const isNextSameSender = index < filtered.length - 1 && filtered[index + 1].sender === msg.sender;
                  const isPrevSameSender = index > 0 && filtered[index - 1].sender === msg.sender;
                  const isGroupLast = !isNextSameSender;
                  const isGroupFirst = !isPrevSameSender;

                  elements.push(
                    <div
                      key={msg.id}
                      id={`msg-${msg.id}`}
                      ref={(el) => setMessageRef(msg.id, el)}
                      className={cn(
                        "transition-all duration-300",
                        isPrevSameSender ? "mt-[2px]" : "mt-[6px]"
                      )}
                    >
                      <ChatMessage
                        message={msg}
                        isCovered={privacyMode && index < messages.length - 1}
                        isGroupLast={isGroupLast}
                        isGroupFirst={isGroupFirst}
                        partnerInitial={recipient.name.slice(0, 1).toUpperCase()}
                        partnerName={recipient.name}
                        onReply={(isBlocked || isBlockedByRecipient) ? undefined : handleReply}
                        onScrollToMessage={handleScrollToMessage}
                        onReaction={(isBlocked || isBlockedByRecipient) ? undefined : onReaction}
                        onExpire={onExpire}
                        onPinMessage={(isBlocked || isBlockedByRecipient) ? undefined : handlePinMessage}
                        onStickerClick={handleStickerClick}
                        onDeleteMessage={(isBlocked || isBlockedByRecipient) ? undefined : onDeleteMessage}
                        onCancelUpload={onCancelUpload}
                        onViewMedia={onViewMedia}
                        onViewProfile={onViewProfile}
                        onEditInitiated={(isBlocked || isBlockedByRecipient) ? undefined : onEditInitiated}
                        onForwardInitiated={(isBlocked || isBlockedByRecipient) ? undefined : onForwardInitiated}
                        onSelectInitiated={(isBlocked || isBlockedByRecipient) ? undefined : onSelectInitiated}
                        isMultiSelectMode={isMultiSelectMode}
                        isSelected={selectedMessageIds?.has(msg.id)}
                        onToggleSelect={onToggleSelect}
                        sessionToken={sessionToken}
                        allMessages={messages}
                      />
                    </div>
                  );
                });

                return elements;
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* ── Input area (Single Floating Pill Card, no redundant nested wrappers) ── */}
      {isBlocked ? (
        <div className="mx-auto my-3 w-[calc(100%-24px)] max-w-[640px] rounded-[18px] border border-border/20 bg-background/85 dark:bg-card/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200">
          <span>🚫 You have blocked this contact.</span>
          <button 
            onClick={handleToggleBlock}
            className="text-primary hover:underline font-bold transition-all ml-1"
          >
            Unblock
          </button>
        </div>
      ) : isBlockedByRecipient ? (
        <div className="mx-auto my-3 w-[calc(100%-24px)] max-w-[640px] rounded-[18px] border border-border/20 bg-background/85 dark:bg-card/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200">
          <span>🚫 You have been blocked by this user. You cannot send messages.</span>
        </div>
      ) : isBlocked ? (
        <div className="mx-auto my-3 w-[calc(100%-24px)] max-w-[640px] rounded-[18px] border border-border/20 bg-background/85 dark:bg-card/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex flex-col sm:flex-row items-center justify-center gap-2.5 shrink-0 select-none animate-in fade-in duration-200">
          <span>🚫 You have blocked this user. Unblock to send messages.</span>
          <button
            onClick={handleToggleBlock}
            className="px-3 py-1 bg-destructive/10 hover:bg-destructive/20 border border-destructive/20 text-destructive rounded-lg text-[10.5px] font-bold uppercase transition-all"
          >
            Unblock
          </button>
        </div>
      ) : (
        <div className="mx-auto my-3 w-[calc(100%-24px)] max-w-[640px] rounded-[24px] shadow-[0_1.5px_3.5px_rgba(0,0,0,0.08)] border border-black/[0.05] dark:border-zinc-800 bg-white dark:bg-secondary flex flex-col p-1.5 relative z-20 shrink-0 transition-all duration-200">
          
          {/* Inline Attachment Dock (expands input container upward) */}
          {isAttachDrawerOpen && (
            <div className="flex items-center justify-around gap-2 px-3 py-2.5 border-b border-black/[0.04] dark:border-zinc-800/60 bg-black/[0.01] dark:bg-white/[0.01] rounded-t-[20px] animate-in fade-in slide-in-from-bottom-2 duration-150">
              {/* Gallery */}
              <button
                type="button"
                onClick={() => {
                  setIsAttachDrawerOpen(false);
                  fileInputRef.current?.click();
                }}
                className="flex flex-col items-center gap-1 hover:opacity-85 active:scale-95 transition-all text-center w-14 shrink-0 cursor-pointer bg-transparent border-0"
              >
                <div className="w-9 h-9 rounded-full bg-[#8e44ad] flex items-center justify-center text-white shadow-xs">
                  <ImageIcon className="size-4.5" />
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground/90">Gallery</span>
              </button>

              {/* Camera */}
              <button
                type="button"
                onClick={() => {
                  setIsAttachDrawerOpen(false);
                  fileInputRef.current?.click();
                }}
                className="flex flex-col items-center gap-1 hover:opacity-85 active:scale-95 transition-all text-center w-14 shrink-0 cursor-pointer bg-transparent border-0"
              >
                <div className="w-9 h-9 rounded-full bg-[#e74c3c] flex items-center justify-center text-white shadow-xs">
                  <CameraIcon className="size-4.5" />
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground/90">Camera</span>
              </button>

              {/* File */}
              <button
                type="button"
                onClick={() => {
                  setIsAttachDrawerOpen(false);
                  genericFileInputRef.current?.click();
                }}
                className="flex flex-col items-center gap-1 hover:opacity-85 active:scale-95 transition-all text-center w-14 shrink-0 cursor-pointer bg-transparent border-0"
              >
                <div className="w-9 h-9 rounded-full bg-[#3498db] flex items-center justify-center text-white shadow-xs">
                  <FileTextIcon className="size-4.5" />
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground/90">File</span>
              </button>

              {/* Location */}
              <button
                type="button"
                onClick={() => {
                  setIsAttachDrawerOpen(false);
                  handleShareLocation();
                }}
                className="flex flex-col items-center gap-1 hover:opacity-85 active:scale-95 transition-all text-center w-14 shrink-0 cursor-pointer bg-transparent border-0"
              >
                <div className="w-9 h-9 rounded-full bg-[#2ecc71] flex items-center justify-center text-white shadow-xs">
                  <MapPinIcon className="size-4.5" />
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground/90">Location</span>
              </button>

              {/* Contact */}
              <button
                type="button"
                onClick={() => {
                  setIsAttachDrawerOpen(false);
                  handleShareContact();
                }}
                className="flex flex-col items-center gap-1 hover:opacity-85 active:scale-95 transition-all text-center w-14 shrink-0 cursor-pointer bg-transparent border-0"
              >
                <div className="w-9 h-9 rounded-full bg-[#e67e22] flex items-center justify-center text-white shadow-xs">
                  <UserIcon className="size-4.5" />
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground/90">Contact</span>
              </button>
            </div>
          )}

          {/* Inline Emoji Dock (expands input container upward) */}
          {showStickerMenu && (
            <div className="w-full border-b border-black/[0.04] dark:border-zinc-800/60 bg-black/[0.01] dark:bg-white/[0.01] rounded-t-[20px] p-2.5 flex flex-col h-[180px] shrink-0 animate-in fade-in slide-in-from-bottom-2 duration-150">
              <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-black/[0.03] dark:border-zinc-800/40">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Emojis</span>
                <button
                  type="button"
                  onClick={() => setShowStickerMenu(false)}
                  className="text-[10px] text-primary hover:underline font-bold bg-transparent border-0 cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="flex-1 overflow-y-auto grid grid-cols-8 gap-2 no-scrollbar justify-items-center py-1">
                {UNIQUE_EMOJIS.map((emo) => (
                  <button
                    key={emo}
                    type="button"
                    onClick={() => {
                      onMessageChange(message + emo);
                      textareaRef.current?.focus();
                    }}
                    className="text-2xl hover:scale-125 active:scale-95 transition-transform select-none leading-none flex items-center justify-center p-1 rounded hover:bg-accent cursor-pointer bg-transparent border-0"
                  >
                    {emo}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Nested Reply Preview (inside the capsule at the top) */}
          {replyingTo && (
            <div className="flex items-center gap-2 mx-1 mt-0.5 mb-1.5 px-2.5 py-1.5 bg-black/[0.02] dark:bg-white/[0.02] rounded-t-[18px] border-l-[3px] border-[#2481cc] dark:border-[#2b5278] select-none animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="flex-1 min-w-0">
                <span className="text-[11.5px] font-bold text-[#2481cc] dark:text-[#5288c1] block">
                  {replyingTo.senderName || (replyingTo.sender === "user" ? "You" : "Hprime")}
                </span>
                <p className="text-[12px] text-muted-foreground line-clamp-1 mt-0.5 truncate">
                  {replyingTo.content.replace(/\n/g, " ")}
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
                className="p-1 hover:text-destructive text-muted-foreground transition-colors bg-transparent shrink-0"
                title="Cancel reply"
              >
                <XIcon className="size-3.5 text-muted-foreground" />
              </button>
            </div>
          )}

          {/* Bottom Horizontal Row controls */}
          <div className="flex items-end w-full min-h-[36px] pb-0.5"
               onMouseMove={handleRecordMouseMove}
               onTouchMove={handleRecordMouseMove}>

              {/* Sticker Picker Button (Sticker/Keyboard toggle) */}
              {!isRecording && !recordingAudioUrl && (
                <div className="shrink-0 flex items-end pl-1.5">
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
                        setIsAttachDrawerOpen(false);
                      }
                      setShowAttachMenu(false);
                    }}
                    className={cn(
                      "size-8.5 rounded-full flex items-center justify-center text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1] transition-all hover:bg-accent/40 bg-transparent shrink-0 active:scale-95 cursor-pointer",
                      showStickerMenu && "text-primary"
                    )}
                    title={showStickerMenu ? "Show Keyboard" : (onSendSticker ? "Sticker Menu" : "Emoji Menu")}
                  >
                    {showStickerMenu ? (
                      <Keyboard className="size-5" />
                    ) : onSendSticker ? (
                      <Sticker className="size-5" />
                    ) : (
                      <Smile className="size-5" />
                    )}
                  </button>
                </div>
              )}

              {/* Active Center Panel */}
              {recordingAudioUrl ? (
                // Audio Preview bar
                <div className="flex-1 flex flex-col gap-2.5 px-1.5 py-1 animate-in fade-in duration-150">
                  <audio
                    ref={audioPreviewRef}
                    src={recordingAudioUrl}
                    onEnded={() => setIsPlayingPreview(false)}
                    className="hidden"
                  />
                  {/* Play & Preview bar */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleTogglePreviewPlay}
                      className="size-8 rounded-full bg-[#2481cc]/15 hover:bg-[#2481cc]/30 text-[#2481cc] dark:text-[#5288c1] flex items-center justify-center transition-all active:scale-95 shrink-0"
                    >
                      {isPlayingPreview ? (
                        <div className="w-2.5 h-2.5 bg-[#2481cc] rounded-xs" />
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="pl-0.5"><path d="M8 5v14l11-7z"/></svg>
                      )}
                    </button>
                    <span className="text-[13px] font-semibold text-foreground flex-1">Voice Note ({formatTime(recordingMs)})</span>
                    <button
                      type="button"
                      onClick={handleDiscardVoiceNote}
                      className="p-1.5 hover:text-destructive text-muted-foreground transition-colors bg-transparent shrink-0"
                      title="Discard Voice Note"
                    >
                      <Trash2 className="size-4.5" />
                    </button>
                  </div>
                  {/* Timer selection button */}
                  <div className="flex items-center gap-2 border-t border-black/[0.03] dark:border-zinc-800/40 pt-2 pb-0.5">
                    <button
                      type="button"
                      onClick={() => setVoiceExpirationMode(voiceExpirationMode === "normal" ? "view_once" : "normal")}
                      className={cn(
                        "px-3 py-1 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer flex items-center gap-1.5 shadow-xs",
                        voiceExpirationMode === "view_once"
                          ? "bg-rose-500 border-rose-400 text-white"
                          : "bg-transparent border-transparent hover:bg-muted text-muted-foreground"
                      )}
                    >
                      <EyeOffIcon className="size-3.5" />
                      <span>View Once</span>
                    </button>
                  </div>
                </div>
              ) : isRecording ? (
                // Recording Mode UI
                <div className="flex-1 flex items-center px-1 animate-in fade-in duration-150">
                  {/* Cancel Recording (Trash) */}
                  <button
                    type="button"
                    onClick={cancelRecording}
                    onMouseDown={(e) => e.preventDefault()}
                    className="p-1 hover:text-destructive text-muted-foreground transition-colors bg-transparent mr-2 shrink-0"
                    title="Cancel recording"
                  >
                    <Trash2 className="size-4.5" />
                  </button>

                  {/* Recording pulse and info */}
                  <span className="inline-block size-2 rounded-full bg-red-500 animate-pulse mr-2 shrink-0" />
                  <span className="text-xs font-semibold text-red-500 uppercase tracking-wider mr-2 shrink-0 animate-pulse">Rec</span>
                  <span className="text-[13px] text-muted-foreground flex-1 truncate">
                    {isRecordLocked ? "Locked Rec..." : "Slide up to Lock"}
                  </span>
                  
                  {/* Slide to lock indicator */}
                  {!isRecordLocked && (
                    <span className="text-[10.5px] text-muted-foreground/60 mr-2 shrink-0 animate-bounce">
                      ↑ Drag Up
                    </span>
                  )}

                  <span className="text-sm tabular-nums text-red-500 font-bold mr-2 shrink-0">
                    {`${Math.floor(recordingMs / 60000)}:${String(Math.floor((recordingMs % 60000) / 1000)).padStart(2, "0")}`}
                  </span>

                  {/* Stop recording button (only in lock mode) */}
                  {isRecordLocked && (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="size-6.5 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-all active:scale-95 shrink-0 shadow-sm mr-1"
                      title="Stop recording"
                    >
                      <div className="size-2 bg-white rounded-xs" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-w-0">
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
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    placeholder={isSpamLocked ? "⚠️ Sending disabled. Stop spamming!" : "Message"}
                    value={message}
                    disabled={isSpamLocked}
                    onFocus={() => {
                      setShowStickerMenu(false);
                    }}
                    onChange={(e) => {
                      onMessageChange(e.target.value);
                      saveDraft(e.target.value);
                      if (showStickerMenu) setShowStickerMenu(false);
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
                  />
                </div>
              )}

              {/* Attachment Button (Paperclip) */}
            {!isRecording && !message.trim() && !recordingAudioUrl && (
              <div className="shrink-0 relative flex items-end pr-0.5">
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={(e) => { handleFileChange(e); }}
                  multiple
                />
                <input
                  type="file"
                  accept="*/*"
                  className="hidden"
                  ref={genericFileInputRef}
                  onChange={(e) => { handleFileChange(e); }}
                  multiple
                />

                <button
                  type="button"
                  disabled={isSpamLocked}
                  onClick={() => {
                    setIsAttachDrawerOpen(p => !p);
                    setShowStickerMenu(false);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  className={cn(
                    "size-8.5 rounded-full flex items-center justify-center text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1] transition-all hover:bg-accent/40 bg-transparent active:scale-95 cursor-pointer",
                    isAttachDrawerOpen && "text-primary"
                  )}
                  title="Attach file"
                >
                  <PaperclipIcon className="size-5" />
                </button>
              </div>
            )}

            {/* Integrated Send/Mic Button (Inside the bottom row of the pill!) */}
            <div className="shrink-0 pl-1 pr-1.5 flex items-end">
              {recordingAudioUrl ? (
                <Button
                  size="icon"
                  onClick={handleSendVoiceNote}
                  onMouseDown={(e) => e.preventDefault()}
                  className="size-8.5 rounded-full bg-[#2481cc] hover:bg-[#2072b4] dark:bg-[#2b5278] dark:hover:bg-[#244263] text-white transition-all hover:scale-105 active:scale-95 flex items-center justify-center border-0"
                  title="Send voice note"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
                </Button>
              ) : message.trim() || imageUrl || !onVoiceSend ? (
                <Button
                  size="icon"
                  onClick={handleSend}
                  onMouseDown={(e) => e.preventDefault()}
                  disabled={isSpamLocked || (!message.trim() && !imageUrl)}
                  className="size-8.5 rounded-full bg-[#2481cc] hover:bg-[#2072b4] dark:bg-[#2b5278] dark:hover:bg-[#244263] text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-50 flex items-center justify-center border-0"
                  title="Send message"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onMouseDown={(e) => { e.preventDefault(); handleRecordMouseDown(e); }}
                  onMouseUp={(e) => { e.preventDefault(); handleRecordMouseUp(); }}
                  onTouchStart={(e) => { e.preventDefault(); handleRecordMouseDown(e); }}
                  onTouchEnd={(e) => { e.preventDefault(); handleRecordMouseUp(); }}
                  disabled={isSpamLocked}
                  className={cn(
                    "size-8.5 rounded-full transition-all flex items-center justify-center bg-transparent cursor-pointer",
                    isRecording
                      ? "bg-red-500 text-white hover:bg-red-600 animate-pulse"
                      : "text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1] hover:bg-accent/40"
                  )}
                  title={isRecording ? "Stop recording" : (recordingMode === "voice" ? "Record voice" : "Record video note")}
                >
                  {isRecording ? (
                    <StopCircleIcon className="size-4.5" />
                  ) : recordingMode === "voice" ? (
                    <MicIcon className="size-5" />
                  ) : (
                    <Video className="size-5" />
                  )}
                </Button>
              )}
            </div>

          </div>
        </div>
      )}
      </div>



      {isEditorOpen && (
        <AttachmentEditorDialog
          files={editorFiles}
          isOpen={isEditorOpen}
          onClose={() => { setIsEditorOpen(false); setEditorFiles([]); }}
          onSend={handleSendEditedMediaBatch}
          defaultViewOnce={disappearingMode}
        />
      )}



      {/* Video Note Recorder */}
      <VideoNoteRecorder
        isOpen={isVideoRecorderOpen}
        onClose={() => setIsVideoRecorderOpen(false)}
        onSend={handleSendVideoNote}
      />

      {/* Delete Chat Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 animate-in fade-in duration-200">
          <div 
            className="fixed inset-0" 
            onClick={() => {
              setShowDeleteModal(false);
              setDeleteForBothChecked(false);
            }} 
          />
          <div className="relative w-full max-w-[270px] rounded-[22px] bg-background/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-border/10 shadow-2xl z-50 overflow-hidden flex flex-col text-center animate-in zoom-in-95 duration-200">
            <div className="pt-5 px-4 pb-4.5 flex flex-col items-center">
              <Trash2 className="size-6 text-destructive mb-2" />
              <h3 className="text-[15.5px] font-bold text-foreground leading-tight">
                Delete Chat?
              </h3>
              <p className="text-[11.5px] text-muted-foreground mt-1.5 leading-normal">
                This will clear the chat history. You can delete it only for yourself or for both ends.
              </p>
            </div>
            
            <div className="flex flex-col border-t border-border/15">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  if (onDeleteChat) {
                    onDeleteChat(true);
                  }
                  setDeleteForBothChecked(false);
                }}
                className="w-full h-11 text-destructive font-semibold hover:bg-muted/50 active:bg-muted/70 transition-colors text-[13.5px] flex items-center justify-center cursor-pointer border-b border-border/10 focus:outline-none"
              >
                Delete for Both Ends
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  if (onDeleteChat) {
                    onDeleteChat(false);
                  }
                  setDeleteForBothChecked(false);
                }}
                className="w-full h-11 text-destructive font-medium hover:bg-muted/50 active:bg-muted/70 transition-colors text-[13.5px] flex items-center justify-center cursor-pointer border-b border-border/10 focus:outline-none"
              >
                Delete for Me Only
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteForBothChecked(false);
                }}
                className="w-full h-11 text-primary font-bold hover:bg-muted/50 active:bg-muted/70 transition-colors text-[13.5px] flex items-center justify-center cursor-pointer focus:outline-none"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Block User Confirmation Modal */}
      {showBlockConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 animate-in fade-in duration-200">
          <div 
            className="fixed inset-0" 
            onClick={() => {
              setShowBlockConfirm(false);
              setDeleteChatOnBlock(false);
            }} 
          />
          <div className="relative w-full max-w-[270px] rounded-[22px] bg-background/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-border/10 shadow-2xl z-50 overflow-hidden flex flex-col text-center animate-in zoom-in-95 duration-200">
            <div className="pt-5 px-4 pb-4.5 flex flex-col items-center">
              <Ban className="size-6 text-destructive mb-2" />
              <h3 className="text-[15.5px] font-bold text-foreground leading-tight">
                Block {recipient.name}?
              </h3>
              <p className="text-[11.5px] text-muted-foreground mt-1.5 leading-normal">
                You will no longer receive their messages. You can choose to keep or erase your chat history.
              </p>
            </div>
            
            <div className="flex flex-col border-t border-border/15">
              <button
                type="button"
                onClick={() => performBlockToggle(true)}
                className="w-full h-11 text-destructive font-semibold hover:bg-muted/50 active:bg-muted/70 transition-colors text-[13.5px] flex items-center justify-center cursor-pointer border-b border-border/10 focus:outline-none"
              >
                Block & Clear Chat
              </button>

              <button
                type="button"
                onClick={() => performBlockToggle(false)}
                className="w-full h-11 text-destructive font-medium hover:bg-muted/50 active:bg-muted/70 transition-colors text-[13.5px] flex items-center justify-center cursor-pointer border-b border-border/10 focus:outline-none"
              >
                Block Only
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowBlockConfirm(false);
                  setDeleteChatOnBlock(false);
                }}
                className="w-full h-11 text-primary font-bold hover:bg-muted/50 active:bg-muted/70 transition-colors text-[13.5px] flex items-center justify-center cursor-pointer focus:outline-none"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}


    </div>
  );
}
