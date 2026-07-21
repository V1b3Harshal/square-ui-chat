const fs = require('fs');
const path = require('path');

// 1. Update components/chat/chat-conversation-view.tsx
const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let viewContent = fs.readFileSync(viewPath, 'utf8');

// Import new icons
viewContent = viewContent.replace(
  `Video, Phone, Share2, ArrowLeft`,
  `Video, Phone, Share2, ArrowLeft, MoreVertical, Bell, BellOff, Ban, UserCheck`
);

// Add onDeleteChat prop to interface
viewContent = viewContent.replace(
  `  onCancelMultiSelect?: () => void;`,
  `  onCancelMultiSelect?: () => void;\n  onDeleteChat?: () => void;`
);

// Destructure onDeleteChat from parameters
viewContent = viewContent.replace(
  `  onCancelMultiSelect,`,
  `  onCancelMultiSelect,\n  onDeleteChat,`
);

// Add state and effect logic at the start of ChatConversationView function
const stateAndEffects = `  // Persisted block/mute states per recipient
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
        updatedList = mutedList.filter(id => id !== recipient.id);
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
        updatedList = blockedList.filter(id => id !== recipient.id);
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

viewContent = viewContent.replace(
  `  const [showStickerMenu, setShowStickerMenu] = useState(false);`,
  `  const [showStickerMenu, setShowStickerMenu] = useState(false);\n${stateAndEffects}`
);

// Inject Actions Dropdown Menu inside the header (next to close button)
const actionsMenuHtml = `          {/* More Actions Dropdown */}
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
                <div className="absolute right-0 mt-10 w-48 rounded-2xl border border-border/20 bg-popover/90 dark:bg-zinc-900/90 backdrop-blur-md p-1.5 shadow-xl z-50 animate-in fade-in slide-in-from-top-1 duration-150">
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
            )}
          </div>`;

viewContent = viewContent.replace(
  `          <Button
            variant="ghost"
            size="icon"
            onClick={onReset}
            className="size-9 rounded-full border border-border/50 bg-secondary/50 hover:bg-destructive/10 hover:text-destructive transition-colors shrink-0"
            title="Close conversation"
          >
            <XIcon className="size-4 text-muted-foreground" />
          </Button>`,
  `${actionsMenuHtml}\n          <Button
            variant="ghost"
            size="icon"
            onClick={onReset}
            className="size-9 rounded-full border border-border/50 bg-secondary/50 hover:bg-destructive/10 hover:text-destructive transition-colors shrink-0"
            title="Close conversation"
          >
            <XIcon className="size-4 text-muted-foreground" />
          </Button>`
);

// Inject block banner conditional layout around the text inputs
viewContent = viewContent.replace(
  `            <div className="rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-2 space-y-2 flex flex-col transition-all duration-200">`,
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
            ) : (
              <div className="rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-2 space-y-2 flex flex-col transition-all duration-200">`
);

// Add closing parentheses for conditional block layout check before input card div ends
// Wait! Let's find exactly the matching div close tags.
// Since the input card wraps:
// <div className="rounded-[18px] ... flex flex-col"> ... </div>
// We can replace the closing tags of the input card!
// Let's verify where the input card ends in chat-conversation-view.tsx.
// Let's print out the last 20 lines of the file.
fs.writeFileSync(viewPath, viewContent, 'utf8');
console.log("chat-conversation-view.tsx partially updated!");
