const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let content = fs.readFileSync(viewPath, 'utf8').replace(/\r\n/g, '\n');

// 1. Update Imports to add Search and Pin
content = content.replace(
  'UserPlus, UserMinus } from "lucide-react";',
  'UserPlus, UserMinus, Search, Pin } from "lucide-react";'
);

// 2. Add conversationId to Props Interface
content = content.replace(
  '  sessionToken?: string | null;\n}',
  '  sessionToken?: string | null;\n  conversationId?: string | null;\n}'
);

// Destructure conversationId
content = content.replace(
  '  sessionToken\n}: ChatConversationViewProps)',
  '  sessionToken,\n  conversationId\n}: ChatConversationViewProps)'
);

// 3. Declare new states
const targetStatesDecl = `  const [showActionMenu, setShowActionMenu] = useState(false);\n  const [showDeleteModal, setShowDeleteModal] = useState(false);\n  const [deleteForBothChecked, setDeleteForBothChecked] = useState(false);`;

const replacementStatesDecl = `  const [showActionMenu, setShowActionMenu] = useState(false);\n  const [showDeleteModal, setShowDeleteModal] = useState(false);\n  const [deleteForBothChecked, setDeleteForBothChecked] = useState(false);\n  const [isPinned, setIsPinned] = useState(false);\n  const [showSearch, setShowSearch] = useState(false);\n  const [messageSearchQuery, setMessageSearchQuery] = useState("");`;

content = content.replace(targetStatesDecl, replacementStatesDecl);

// 4. Overhaul relation states effect to query pinned state & handle toggle pin + save drafts
const targetLoadRelationStates = `  // Synchronize contacts and blocks lists from DB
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
  }, [recipient?.id, sessionToken]);`;

const replacementLoadRelationStates = `  // Synchronize contacts, blocks, pinned states from DB and local storage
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

    // Load Pinned Status
    if (currentUser?.id && conversationId) {
      try {
        const pinnedKey = \`pinned_chats_\${currentUser.id}\`;
        const pinnedStr = localStorage.getItem(pinnedKey);
        const pinnedList = pinnedStr ? JSON.parse(pinnedStr) : [];
        setIsPinned(pinnedList.includes(conversationId));
      } catch {}
    }
  }, [recipient?.id, sessionToken, conversationId, currentUser?.id]);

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

  // Load draft text on room load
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
  }, [conversationId, currentUser?.id]);`;

content = content.replace(targetLoadRelationStates, replacementLoadRelationStates);

// 5. Update text composer onChange to write to drafts
content = content.replace(
  'onChange={(e) => onMessageChange(e.target.value)}',
  'onChange={(e) => { onMessageChange(e.target.value); saveDraft(e.target.value); }}'
);

// 6. Clear active draft on message dispatch
const targetHandleSend = `  const handleSend = () => {
    if (!message.trim() && !imageUrl) return;
    if (navigator.vibrate) navigator.vibrate(30);
    onSend(message, replyingTo || undefined);
    setReplyingTo(null);`;

const replacementHandleSend = `  const handleSend = () => {
    if (!message.trim() && !imageUrl) return;
    if (navigator.vibrate) navigator.vibrate(30);
    onSend(message, replyingTo || undefined);
    onMessageChange("");
    saveDraft(""); // Clear draft
    setReplyingTo(null);`;

content = content.replace(targetHandleSend, replacementHandleSend);

// 7. Inject Pin/Unpin button inside header dropdown options list
const targetDropdownList = `                <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl border border-border/20 bg-popover/90 dark:bg-zinc-900/90 backdrop-blur-md p-1.5 shadow-xl z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  {/* Contact Toggle */}
                  <button
                    onClick={handleToggleContact}`;

const replacementDropdownList = `                <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl border border-border/20 bg-popover/90 dark:bg-zinc-900/90 backdrop-blur-md p-1.5 shadow-xl z-50 animate-in fade-in slide-in-from-top-1 duration-150">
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
                    onClick={handleToggleContact}`;

content = content.replace(targetDropdownList, replacementDropdownList);

// 8. Fix the broken Avatar fallback block inside the header
const targetBrokenAvatar = `            <Avatar className="size-9 border border-border shrink-0">
              {(recipient.pfpUrl && !isBlockedByRecipient) ? (
                <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
              ) : isBlocked ? (
            <div className="rounded-none md:rounded-[18px] border-x-0 border-b-0 md:border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200">
              <span>🚫 You have blocked this contact.</span>
              <button 
                onClick={handleToggleBlock}
                className="text-primary hover:underline font-bold transition-all ml-1"
              >
                Unblock
              </button>
            </div>
          ) : (
                <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm uppercase">
                  {recipient.name.slice(0, 2)}
                </AvatarFallback>
              )}
            </Avatar>`;

const replacementBrokenAvatar = `            <Avatar className="size-9 border border-border shrink-0">
              {(recipient.pfpUrl && !isBlockedByRecipient) ? (
                <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
              ) : (
                <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm uppercase">
                  {recipient.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              )}
            </Avatar>`;

content = content.replace(targetBrokenAvatar, replacementBrokenAvatar);

// 9. Inject the search button inside the header next to the three-dot trigger
const targetMoreOptionsButton = `          {/* More Actions Dropdown */}
          <div className="relative shrink-0 flex items-center">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowActionMenu((prev) => !prev)}
              className="size-9 rounded-full bg-secondary/50 hover:bg-secondary text-muted-foreground transition-all duration-200"
              title="More options"
            >
              <MoreVertical className="size-4" />
            </Button>`;

const replacementMoreOptionsButton = `          {/* Search Button */}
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
            </Button>`;

content = content.replace(targetMoreOptionsButton, replacementMoreOptionsButton);

// 10. Update the header card box container layout to support rendering the search input box
const targetHeaderBox = `      {/* ── Floating Header Bar ── */}
      <div className="flex items-center justify-between mx-0 mt-0 md:mx-2 md:mt-2 px-3 py-2 rounded-none md:rounded-[16px] border-x-0 border-t-0 md:border border-border/20 bg-background/80 dark:bg-zinc-950/80 backdrop-blur-md z-30 shrink-0">`;

const replacementHeaderBox = `      {/* ── Floating Header Bar ── */}
      <div className="flex flex-col mx-0 mt-0 md:mx-2 md:mt-2 rounded-none md:rounded-[16px] border-x-0 border-t-0 md:border border-border/20 bg-background/80 dark:bg-zinc-950/80 backdrop-blur-md z-30 shrink-0">
        <div className="flex items-center justify-between w-full px-3 py-2">`;

content = content.replace(targetHeaderBox, replacementHeaderBox);

// Close the inner row div of the header
const targetHeaderRowClose = `          </div>
        </div>

        {/* Timer countdown pill */}`;

const replacementHeaderRowClose = `          </div>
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

        {/* Timer countdown pill */}`;

content = content.replace(targetHeaderRowClose, replacementHeaderRowClose);

// 11. Overhaul the messages grid listing array mapping to filter by search query
const targetMessageListing = `            {messages.map((msg, index) => (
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

const replacementMessageListing = `            {(() => {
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
                    onStickerClick={handleStickerClick}
                  />
                </div>
              ));
            })()}`;

content = content.replace(targetMessageListing, replacementMessageListing);

fs.writeFileSync(viewPath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Successfully overhaled chat-conversation-view.tsx with Pinned Chats, Search, and Drafts!");
