const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let content = fs.readFileSync(viewPath, 'utf8').replace(/\r\n/g, '\n');

// 1. Update lucide-react imports to add UserPlus and UserMinus
content = content.replace(
  `MoreVertical, Bell, BellOff, Ban, UserCheck`,
  `MoreVertical, Bell, BellOff, Ban, UserCheck, UserPlus, UserMinus`
);

// 2. Add sessionToken to Props interface
content = content.replace(
  `  currentUser: any;\n  onDeleteChat?: () => void;`,
  `  currentUser: any;\n  onDeleteChat?: () => void;\n  sessionToken?: string | null;`
);

// Destructure sessionToken
content = content.replace(
  `  currentUser,\n  onDeleteChat,\n  onViewProfile\n}: ChatConversationViewProps)`,
  `  currentUser,\n  onDeleteChat,\n  onViewProfile,\n  sessionToken\n}: ChatConversationViewProps)`
);

// 3. Replace the block checking state and effects block
const targetStatesCode = `  // Persisted block/mute states per recipient
  const [isMuted, setIsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);

  useEffect(() => {
    if (!recipient?.id) return;
    try {
      const mutedKey = 'muted_users';
      const mutedStr = localStorage.getItem(mutedKey);
      const mutedList = mutedStr ? JSON.parse(mutedStr) : [];
      setIsMuted(mutedList.includes(recipient.id));
    } catch (e) {
      console.error(e);
    }
    try {
      const blockedKey = 'blocked_users';
      const blockedStr = localStorage.getItem(blockedKey);
      const blockedList = blockedStr ? JSON.parse(blockedStr) : [];
      setIsBlocked(blockedList.includes(recipient.id));
    } catch (e) {
      console.error(e);
    }
  }, [recipient?.id]);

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

  const handleToggleBlock = () => {
    try {
      const blockedKey = 'blocked_users';
      const blockedStr = localStorage.getItem(blockedKey);
      const blockedList = blockedStr ? JSON.parse(blockedStr) : [];
      let updatedList = [];
      if (isBlocked) {
        updatedList = blockedList.filter((id: string) => id !== recipient.id);
        setIsBlocked(false);
      } else {
        updatedList = [...blockedList, recipient.id];
        setIsBlocked(true);
      }
      localStorage.setItem(blockedKey, JSON.stringify(updatedList));
      setShowActionMenu(false);
    } catch (e) {
      console.error(e);
    }
  };`;

const replacementStatesCode = `  // Persisted block/mute/contacts states
  const [isMuted, setIsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [isBlockedByRecipient, setIsBlockedByRecipient] = useState(false);
  const [isContact, setIsContact] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);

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
  }, [recipient?.id, sessionToken]);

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
  };`;

content = content.replace(targetStatesCode, replacementStatesCode);

// 4. Update Header Details click behavior to respect desktop and blocker limitations
content = content.replace(
  `            onClick={() => onViewProfile?.(recipient)}`,
  `            onClick={() => {
              if (window.innerWidth < 768 && !isBlockedByRecipient) {
                onViewProfile?.(recipient);
              }
            }}`
);

// Set conditional styles for cursor and hover based on blocker/desktop
content = content.replace(
  `className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer hover:opacity-85 transition-opacity"`,
  `className={cn(
              "flex items-center gap-2.5 min-w-0 flex-1 transition-opacity",
              (window.innerWidth >= 768 || isBlockedByRecipient) ? "cursor-default hover:opacity-100" : "cursor-pointer hover:opacity-85"
            )}`
);

// 5. Hide Avatar profile photo and online status if recipient has blocked current user
const targetAvatarBlock = `{recipient.pfpUrl ? (
              <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
            ) : (`;

const replacementAvatarBlock = `{(recipient.pfpUrl && !isBlockedByRecipient) ? (
              <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
            ) : (`;

content = content.replace(targetAvatarBlock, replacementAvatarBlock);

// Hide online status
content = content.replace(
  `              {adminLastSeen && Date.now() - adminLastSeen < 30000 && (
                <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
              )}`,
  `              {adminLastSeen && Date.now() - adminLastSeen < 30000 && !isBlockedByRecipient && (
                <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
              )}`
);

content = content.replace(
  `              {adminLastSeen && Date.now() - adminLastSeen >= 30000
                ? \`Active \${formatLastSeen(adminLastSeen)}\`
                : \`@\${recipient.username}\`}`,
  `              {isBlockedByRecipient
                ? "Offline"
                : adminLastSeen && Date.now() - adminLastSeen >= 30000
                ? \`Active \${formatLastSeen(adminLastSeen)}\`
                : \`@\${recipient.username}\`}`
);

// 6. Update Actions Dropdown Menu layout positioning, icons, and items list
const targetActionsDropdown = `            {showActionMenu && (
              <>
                <div 
                  className="fixed inset-0 z-40 bg-transparent" 
                  onClick={() => setShowActionMenu(false)}
                />
                <div className="absolute right-0 mt-10 w-48 rounded-2xl border border-border/20 bg-popover/90 dark:bg-zinc-950/90 backdrop-blur-md p-1.5 shadow-xl z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  <button
                    onClick={handleToggleMute}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-foreground hover:bg-secondary rounded-xl text-left transition-colors"
                  >
                    {isMuted ? (
                      <>
                        <BellOff className="size-3.5 text-amber-500 shrink-0" />
                        Unmute Notifications
                      </>
                    ) : (
                      <>
                        <Bell className="size-3.5 text-muted-foreground shrink-0" />
                        Mute Notifications
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleToggleBlock}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-foreground hover:bg-secondary rounded-xl text-left transition-colors"
                  >
                    {isBlocked ? (
                      <>
                        <UserCheck className="size-3.5 text-emerald-500 shrink-0" />
                        Unblock Contact
                      </>
                    ) : (
                      <>
                        <Ban className="size-3.5 text-destructive shrink-0" />
                        Block Contact
                      </>
                    )}
                  </button>

                  <div className="h-px bg-border/40 my-1" />

                  <button
                    onClick={() => {
                      setShowActionMenu(false);
                      if (onDeleteChat) onDeleteChat();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-xl text-left transition-colors"
                  >
                    <Trash2 className="size-3.5 shrink-0" />
                    Delete Chat History
                  </button>
                </div>
              </>
            )}`;

const replacementActionsDropdown = `            {showActionMenu && (
              <>
                <div 
                  className="fixed inset-0 z-40 bg-transparent" 
                  onClick={() => setShowActionMenu(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl border border-border/20 bg-popover/90 dark:bg-zinc-950/90 backdrop-blur-md p-1.5 shadow-xl z-50 animate-in fade-in slide-in-from-top-1 duration-155">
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

                  {/* Clear/Delete Chat */}
                  <button
                    onClick={() => {
                      setShowActionMenu(false);
                      if (onDeleteChat) onDeleteChat();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-xl text-left transition-colors"
                  >
                    <Trash2 className="size-3.5 shrink-0" />
                    Delete Chat
                  </button>
                </div>
              </>
            )}`;

content = content.replace(targetActionsDropdown, replacementActionsDropdown);

// 7. Enforce Telegram-style blocker checks on input bar layout
content = content.replace(
  `            {isBlocked ? (
              <div className="rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200">
                <span>🚫 You have blocked this contact.</span>
                <button 
                  onClick={handleToggleBlock}
                  className="text-primary hover:underline font-bold transition-all ml-1"
                >
                  Unblock
                </button>
              </div>
            ) : (`,
  `            {isBlocked ? (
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
            ) : (`
);

fs.writeFileSync(viewPath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Successfully overhaled chat-conversation-view.tsx blocking and contacts!");
