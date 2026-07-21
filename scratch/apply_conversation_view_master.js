const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let content = fs.readFileSync(viewPath, 'utf8').replace(/\r\n/g, '\n');

// 1. Update Imports
content = content.replace(
  'import { useRef, useState, useEffect, useCallback, useMemo } from "react";',
  'import { useRef, useState, useEffect, useCallback, useMemo } from "react";\nimport { supabase } from "@/lib/supabase";'
);

content = content.replace(
  'XIcon, PaperclipIcon, EyeIcon, EyeOffIcon, MicIcon, StopCircleIcon, Github, Smile, MenuIcon, Sticker, Keyboard, Trash2, Check, Star, Video, Phone, Share2, ArrowLeft',
  'XIcon, PaperclipIcon, EyeIcon, EyeOffIcon, MicIcon, StopCircleIcon, Github, Smile, MenuIcon, Sticker, Keyboard, Trash2, Check, Star, Video, Phone, Share2, ArrowLeft, MoreVertical, Bell, BellOff, Ban, UserCheck, UserPlus, UserMinus, Search, Pin, Pencil'
);

// 2. Overhaul Props Interface to include ALL basic, block/contacts, and edit/multi-select callbacks
content = content.replace(
  `interface ChatConversationViewProps {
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
  onInitiateCall?: (type: "audio" | "video") => void;
}`,
  `interface ChatConversationViewProps {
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
}`
);

// Destructure props in Component params list
content = content.replace(
  `export function ChatConversationView({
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
  onInitiateCall,
}: ChatConversationViewProps) {`,
  `export function ChatConversationView({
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
  onInitiateCall,
  recipient,
  currentUser,
  onDeleteChat,
  onClearChat,
  onViewProfile,
  sessionToken,
  conversationId,
  onDeleteMessage,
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
  onCancelMultiSelect
}: ChatConversationViewProps) {`
);

// 3. Declare state variables and helper effects
const targetStatesStart = `  const [replyingTo, setReplyingTo] = useState<ReplyTo | null>(null);`;
const replacementStatesStart = `  const [replyingTo, setReplyingTo] = useState<ReplyTo | null>(null);
  
  // Persisted block/mute/contacts states
  const [isMuted, setIsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [isBlockedByRecipient, setIsBlockedByRecipient] = useState(false);
  const [isContact, setIsContact] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteForBothChecked, setDeleteForBothChecked] = useState(false);
  
  // Telegram-style pinned chat, search query, drafts, pinned messages states
  const [isPinned, setIsPinned] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [messageSearchQuery, setMessageSearchQuery] = useState("");
  const [pinnedMessageId, setPinnedMessageId] = useState<string | null>(null);

  // Synchronize contacts and blocks lists from DB
  const loadRelationStates = async () => {
    if (!recipient?.id || !sessionToken) return;
    try {
      // 1. Fetch Blocks
      const blockRes = await fetch("/api/blocks", {
        headers: { Authorization: \`Bearer \${sessionToken}\` }
      });
      if (blockRes.ok) {
        const blockData = await blockRes.json();
        setIsBlocked((blockData.blockedIds || []).includes(recipient.id));
        setIsBlockedByRecipient((blockData.blockerIds || []).includes(recipient.id));
      }
      
      // 2. Fetch Contacts
      const contactRes = await fetch("/api/contacts", {
        headers: { Authorization: \`Bearer \${sessionToken}\` }
      });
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
        const pinnedKey = \`pinned_chats_\${currentUser.id}\`;
        const pinnedStr = localStorage.getItem(pinnedKey);
        const pinnedList = pinnedStr ? JSON.parse(pinnedStr) : [];
        setIsPinned(pinnedList.includes(conversationId));
      } catch {}
    }
  }, [recipient?.id, sessionToken, conversationId, currentUser?.id]);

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
    try {
      const res = await fetch("/api/blocks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: \`Bearer \${sessionToken}\`
        },
        body: JSON.stringify({ targetId: recipient.id })
      });
      if (res.ok) {
        const data = await res.json();
        setIsBlocked(data.blocked);
        setShowActionMenu(false);
      }
    } catch (e) {
      console.error("Toggle block failed:", e);
    }
  };

  const handleToggleContact = async () => {
    if (!recipient?.id || !sessionToken) return;
    try {
      if (isContact) {
        const res = await fetch(\`/api/contacts?contactId=\${recipient.id}\`, {
          method: "DELETE",
          headers: { Authorization: \`Bearer \${sessionToken}\` }
        });
        if (res.ok) setIsContact(false);
      } else {
        const res = await fetch("/api/contacts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: \`Bearer \${sessionToken}\`
          },
          body: JSON.stringify({ contactId: recipient.id })
        });
        if (res.ok) setIsContact(true);
      }
      setShowActionMenu(false);
    } catch (e) {
      console.error("Toggle contact failed:", e);
    }
  };

  const handleTogglePin = () => {
    if (!conversationId || !currentUser?.id) return;
    try {
      const pinnedKey = \`pinned_chats_\${currentUser.id}\`;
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
      const draftsKey = \`drafts_\${currentUser.id}\`;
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
      const draftsKey = \`drafts_\${currentUser.id}\`;
      const draftsStr = localStorage.getItem(draftsKey);
      const draftsObj = draftsStr ? JSON.parse(draftsStr) : {};
      const activeDraft = draftsObj[conversationId] || "";
      onMessageChange(activeDraft);
    } catch {}
    // Reset search box when switching chats
    setShowSearch(false);
    setMessageSearchQuery("");
  }, [conversationId, currentUser?.id]);

  const [pinnedMessageId, setPinnedMessageId] = useState<string | null>(null);

  const loadPinnedMessage = async () => {
    if (!conversationId || !sessionToken) return;
    try {
      const res = await fetch(\`/api/chat/conversations?conversationId=\${conversationId}\`, {
        headers: { Authorization: \`Bearer \${sessionToken}\` }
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
      .channel(\`chat-conversation-pinned-\${conversationId}-\${Math.random().toString(36).substring(2, 9)}\`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "conversations",
          filter: \`id=eq.\${conversationId}\`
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
          Authorization: \`Bearer \${sessionToken}\`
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
      const res = await fetch(\`/api/chat/conversations/pin?conversationId=\${conversationId}\`, {
        method: "DELETE",
        headers: { Authorization: \`Bearer \${sessionToken}\` }
      });
      if (res.ok) {
        setPinnedMessageId(null);
      }
    } catch (e) {
      console.error("Failed to unpin message:", e);
    }
  };`;

content = content.replace(targetStatesStart, replacementStatesStart);

// 4. Overhaul handleSend to clear draft on dispatch
content = content.replace(
  `  const handleSend = () => {
    if (!message.trim() && !imageUrl) return;
    if (navigator.vibrate) navigator.vibrate(30);
    onSend(message, replyingTo || undefined);
    setReplyingTo(null);`,
  `  const handleSend = () => {
    if (!message.trim() && !imageUrl) return;
    if (navigator.vibrate) navigator.vibrate(30);
    onSend(message, replyingTo || undefined);
    onMessageChange("");
    saveDraft(""); // Clear draft
    setReplyingTo(null);`
);

// 5. Update textarea triggers to write to drafts
content = content.replace(
  `                    onChange={(e) => {
                      onMessageChange(e.target.value);
                      if (showStickerMenu) setShowStickerMenu(false);`,
  `                    onChange={(e) => {
                      onMessageChange(e.target.value);
                      saveDraft(e.target.value);
                      if (showStickerMenu) setShowStickerMenu(false);`
);

// 6. Overhaul Header Bar completely
const targetHeaderBlock = `      {/* ── Header bar ── */}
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
          {onInitiateCall && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onInitiateCall("audio")}
                className="size-9 rounded-full bg-secondary/50 hover:bg-emerald-500/10 hover:text-emerald-500 text-muted-foreground transition-all duration-200"
                title="Voice call with admin"
              >
                <Phone className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onInitiateCall("video")}
                className="size-9 rounded-full bg-secondary/50 hover:bg-emerald-500/10 hover:text-emerald-500 text-muted-foreground transition-all duration-200"
                title="Video call with admin"
              >
                <Video className="size-4" />
              </Button>
            </>
          )}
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
      </div>`;

const replacementHeaderBlock = `      {/* ── Floating Header Bar ── */}
      <div className="flex flex-col mx-0 mt-0 md:mx-2 md:mt-2 rounded-none md:rounded-[16px] border-x-0 border-t-0 md:border border-border/20 bg-background/80 dark:bg-zinc-950/80 backdrop-blur-md z-30 shrink-0">
        <div className="flex items-center justify-between w-full px-3 py-2">
          {/* Recipient Profile Info */}
          <div className="flex-grow-0 flex-shrink flex items-center gap-2.5 min-w-0">
            {onMenuClick && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onMenuClick}
                className="md:hidden size-9 rounded-full bg-secondary/50 flex items-center justify-center shrink-0 mr-1"
                title="Open menu"
              >
                <MenuIcon className="size-5 text-muted-foreground" />
              </Button>
            )}

            <div 
              onClick={() => {
                if (window.innerWidth < 768 && !isBlockedByRecipient) {
                  onViewProfile?.(recipient);
                }
              }}
              className={cn(
                "flex items-center gap-2.5 min-w-0 flex-1 transition-opacity",
                (window.innerWidth >= 768 || isBlockedByRecipient) ? "cursor-default hover:opacity-100" : "cursor-pointer hover:opacity-85"
              )}
            >
              <Avatar className="size-9 border border-border shrink-0">
                {(recipient.pfpUrl && !isBlockedByRecipient) ? (
                  <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
                ) : (
                  <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm uppercase">
                    {recipient.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                )}
              </Avatar>

              <div className="flex flex-col min-w-0 text-left">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-xs text-foreground truncate">{recipient.name}</span>
                  {adminLastSeen && Date.now() - adminLastSeen < 30000 && !isBlockedByRecipient && (
                    <span className="size-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground truncate">
                  {isBlockedByRecipient
                    ? "Offline"
                    : adminLastSeen && Date.now() - adminLastSeen >= 30000
                    ? \`Active \${formatLastSeen(adminLastSeen)}\`
                    : \`@\${recipient.username}\`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {timeLeft !== null && timeLeft > 0 && (
              <div className="text-xs font-mono px-2 py-1 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20 font-bold shrink-0">
                ⏱ {formatTime(timeLeft)}
              </div>
            )}

            {onInitiateCall && !isBlockedByRecipient && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onInitiateCall("audio")}
                  className="size-9 rounded-full bg-secondary/50 hover:bg-emerald-500/10 hover:text-emerald-500 text-muted-foreground transition-all duration-200"
                  title="Voice call"
                >
                  <Phone className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onInitiateCall("video")}
                  className="size-9 rounded-full bg-secondary/50 hover:bg-emerald-500/10 hover:text-emerald-500 text-muted-foreground transition-all duration-200"
                  title="Video call"
                >
                  <Video className="size-4" />
                </Button>
              </>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setPrivacyMode(!privacyMode)}
              className={cn("size-9 rounded-full bg-secondary/50", privacyMode && "bg-primary/10 text-primary")}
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
              className="size-9 rounded-full border border-border/50 bg-secondary/50 hover:bg-destructive/10 hover:text-destructive transition-colors shrink-0"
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
                "size-9 rounded-full transition-all duration-200",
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
                  <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl border border-border/20 bg-popover/90 dark:bg-zinc-950/90 backdrop-blur-md p-1.5 shadow-xl z-50 animate-in fade-in slide-in-from-top-1 duration-155">
                    {/* Pin/Unpin Chat Toggle */}
                    {conversationId && (
                      <button
                        onClick={handleTogglePin}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-secondary rounded-xl text-left transition-colors"
                      >
                        <Pin className="size-3.5 text-primary shrink-0" />
                        {isPinned ? "Unpin Chat" : "Pin Chat"}
                      </button>
                    )}

                    {/* Contact Toggle */}
                    <button
                      onClick={handleToggleContact}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-secondary rounded-xl text-left transition-colors"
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
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-secondary rounded-xl text-left transition-colors"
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
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-secondary rounded-xl text-left transition-colors"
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
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-xl text-left transition-colors"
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
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-xl text-left transition-colors"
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
      </div>`;

content = content.replace(targetHeaderBlock, replacementHeaderBlock);

// 7. Inject Block warning & Pinned message banner inside Banners Container
const targetBannersBlock = `      {/* ── Session ended / replaced banner ── */}
      {showEnded && (`;

const replacementBannersBlock = `      {/* ── Banners Container ── */}
      <div className="flex flex-col gap-1.5 px-2 z-20 shrink-0">
        {/* Pinned Message Banner */}
        {pinnedMessageId && (
          (() => {
            const pinnedMsg = messages.find((m) => m.id === pinnedMessageId);
            if (!pinnedMsg) return null;
            return (
              <div
                onClick={() => handleScrollToMessage(pinnedMessageId)}
                className="mt-1.5 mx-0 md:mx-2 px-3.5 py-2 rounded-xl border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md flex items-center justify-between text-xs cursor-pointer select-none animate-in slide-in-from-top-2 duration-200 shadow-md group shrink-0"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="size-6 flex items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                    <Pin className="size-3 text-primary rotate-45" />
                  </div>
                  <div className="min-w-0 text-left">
                    <p className="text-[10px] font-bold text-primary leading-tight">Pinned Message</p>
                    <p className="text-[10px] text-muted-foreground truncate leading-normal mt-0.5 max-w-[200px] sm:max-w-[400px]">
                      {pinnedMsg.content || (pinnedMsg.imageUrl ? "🖼 Photo" : "📎 Attachment")}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleUnpinMessage}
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
      {showEnded && (`;

content = content.replace(targetBannersBlock, replacementBannersBlock);

// 8. Update messages grid list mapping to filter by search query & bind handlePinMessage + edit/multi-select callbacks
const targetMessagesMap = `              {messages.map((msg, index) => (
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
              ))}`;

const replacementMessagesMap = `              {(() => {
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

                return filtered.map((msg, index) => (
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
                      onPinMessage={handlePinMessage}
                      onStickerClick={handleStickerClick}
                      onDeleteMessage={onDeleteMessage}
                      onEditInitiated={onEditInitiated}
                      onForwardInitiated={onForwardInitiated}
                      onSelectInitiated={onSelectInitiated}
                      isMultiSelectMode={isMultiSelectMode}
                      isSelected={selectedMessageIds?.has(msg.id)}
                      onToggleSelect={onToggleSelect}
                    />
                  </div>
                ));
              })()}`;

content = content.replace(targetMessagesMap, replacementMessagesMap);

// 9. Update input area block with block checks wrapper
const targetInputArea = `      {/* ── Input area ── */}
      <div className="px-3 md:px-6 py-3 bg-sidebar dark:bg-sidebar border-t border-sidebar-border/60">
        <div className="max-w-[640px] mx-auto relative">`;

const replacementInputArea = `      {/* ── Input area ── */}
      <div className="px-3 md:px-6 py-3 bg-sidebar dark:bg-sidebar border-t border-sidebar-border/60">
        <div className="max-w-[640px] mx-auto relative">
          {isBlocked ? (
            <div className="rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200">
              <span>🚫 You have blocked this contact.</span>
              <button 
                onClick={handleToggleBlock}
                className="text-primary hover:underline font-bold transition-all ml-1"
              >
                Unblock
              </button>
            </div>
          ) : isBlockedByRecipient ? (
            <div className="rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200">
              <span>🚫 Sending disabled. You cannot message this user.</span>
            </div>
          ) : (
            <>`;

content = content.replace(targetInputArea, replacementInputArea);

// Close input area wrapper correctly closing JSX fragments and conditional checks
const targetInputAreaClose = `              </div>
            </div>
          </div>
        </div>`;

const replacementInputAreaClose = `              </div>
            </div>
            </>
          )}
          </div>
        </div>`;

content = content.replace(targetInputAreaClose, replacementInputAreaClose);

// 10. Inject delete modal before ending container tags
const targetClosingTags = `        </div>
    </div>
  );
}`;

const replacementClosingTags = `        </div>

      {/* Delete Chat Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div 
            className="fixed inset-0" 
            onClick={() => setShowDeleteModal(false)} 
          />
          <div className="relative w-full max-w-sm rounded-[24px] border border-border/20 bg-background/85 dark:bg-zinc-900/85 backdrop-blur-md p-6 shadow-2xl z-50 animate-in zoom-in-95 duration-200 text-left">
            <h3 className="text-sm font-bold text-foreground mb-2 flex items-center gap-2">
              <Trash2 className="size-4.5 text-destructive" />
              Delete Chat
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed mb-4">
              Are you sure you want to delete this chat with <span className="font-bold text-foreground">{recipient.name}</span>? This will clear the chat history from your view.
            </p>
            
            <div className="flex items-center gap-2.5 mb-5 select-none">
              <input
                type="checkbox"
                id="deleteForBoth"
                checked={deleteForBothChecked}
                onChange={(e) => setDeleteForBothChecked(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary size-4"
              />
              <label htmlFor="deleteForBoth" className="text-xs font-semibold text-foreground cursor-pointer">
                Also delete for {recipient.name}
              </label>
            </div>

            <div className="flex justify-end gap-2.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteForBothChecked(false);
                }}
                className="rounded-xl px-4 font-semibold text-xs text-muted-foreground hover:bg-secondary"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  setShowDeleteModal(false);
                  if (onDeleteChat) {
                    onDeleteChat(deleteForBothChecked);
                  }
                  setDeleteForBothChecked(false);
                }}
                className="rounded-xl px-4 font-semibold text-xs shadow-md shadow-destructive/15"
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}`;

content = content.replace(targetClosingTags, replacementClosingTags);

// 11. Add Avatar and ChatRightPanel imports
content = content.replace(
  'import { ThemeToggle } from "@/components/theme-toggle";',
  'import { ThemeToggle } from "@/components/theme-toggle";\nimport { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";'
);

fs.writeFileSync(viewPath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-conversation-view.tsx MASTER updates applied successfully!");
