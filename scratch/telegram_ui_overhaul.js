const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Add ArrowLeft import to lucide-react line
const targetImport = 'import { XIcon, PaperclipIcon, EyeIcon, EyeOffIcon, MicIcon, StopCircleIcon, Github, Smile, MenuIcon, Sticker, Keyboard, Trash2, Check, Star, Video, Phone, MoreVertical, Bell, BellOff, Ban, UserCheck, UserPlus, UserMinus, Search, Pin, Pencil, Loader2 } from "lucide-react";';
const replacementImport = 'import { XIcon, PaperclipIcon, EyeIcon, EyeOffIcon, MicIcon, StopCircleIcon, Github, Smile, MenuIcon, Sticker, Keyboard, Trash2, Check, Star, Video, Phone, MoreVertical, Bell, BellOff, Ban, UserCheck, UserPlus, UserMinus, Search, Pin, Pencil, Loader2, ArrowLeft } from "lucide-react";';

if (content.includes(targetImport)) {
  content = content.replace(targetImport, replacementImport);
  console.log("ArrowLeft imported!");
} else {
  console.error("Target import statement not found!");
}

// 2. Overhaul mobile back button / avatar info block
const targetProfileBlock = `          {/* Recipient Profile Info */}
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
            </div>`;

const replacementProfileBlock = `          {/* Recipient Profile Info */}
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
                    ? \`last seen \${formatLastSeen(adminLastSeen)}\`
                    : "last seen recently"}
                </span>
              </div>
            </div>`;

if (content.includes(targetProfileBlock)) {
  content = content.replace(targetProfileBlock, replacementProfileBlock);
  console.log("Header profile block updated!");
} else {
  console.error("Target profile block not found!");
}

// 3. Hide other action buttons in header on mobile (add hidden md:inline-flex)
const targetCallBtn = `            {onInitiateCall && !isBlockedByRecipient && (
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
            )}`;

const replacementCallBtn = `            {onInitiateCall && !isBlockedByRecipient && (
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
            )}`;

if (content.includes(targetCallBtn)) {
  content = content.replace(targetCallBtn, replacementCallBtn);
  console.log("Call buttons hidden on mobile!");
}

const targetPrivacyBtn = `            <Button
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
              className={cn("size-9 rounded-full bg-secondary/50", showSearch && "bg-primary/10 text-primary")}
              title="Search messages"
            >
              <Search className="size-4" />
            </Button>`;

const replacementPrivacyBtn = `            <Button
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
              className={cn("hidden md:inline-flex size-9 rounded-full bg-secondary/50", showSearch && "bg-primary/10 text-primary")}
              title="Search messages"
            >
              <Search className="size-4" />
            </Button>`;

if (content.includes(targetPrivacyBtn)) {
  content = content.replace(targetPrivacyBtn, replacementPrivacyBtn);
  console.log("Other action buttons hidden on mobile!");
}

// 4. Overhaul input area: replace bg-sidebar with bg-transparent and border-t with none
const targetInputAreaBg = '<div className="px-3 md:px-6 py-3 bg-sidebar dark:bg-sidebar border-t border-sidebar-border/60">';
const replacementInputAreaBg = '<div className="px-3 md:px-6 py-3 bg-transparent z-20 shrink-0">';

if (content.includes(targetInputAreaBg)) {
  content = content.replace(targetInputAreaBg, replacementInputAreaBg);
  console.log("Input area container background set to transparent!");
}

// 5. Overhaul input capsule (solid white/slate background, clean shadow)
const targetInputCapsule = '<div className="flex-1 rounded-[24px] border border-border/40 bg-background/55 dark:bg-[#1a1a1c]/60 backdrop-blur-md shadow-inner flex items-center px-1.5 py-1 min-h-[44px] relative">';
const replacementInputCapsule = '<div className="flex-1 rounded-[24px] shadow-[0_1px_3px_rgba(0,0,0,0.12)] border border-black/[0.06] dark:border-zinc-800 bg-white dark:bg-[#182533] flex items-center px-1.5 py-1 min-h-[44px] relative">';

if (content.includes(targetInputCapsule)) {
  content = content.replace(targetInputCapsule, replacementInputCapsule);
  console.log("Input capsule styles updated!");
}

// 6. Overhaul Textarea placeholder text
const targetPlaceholder = 'placeholder={isSpamLocked ? "⚠️ Sending disabled. Stop spamming!" : "Type a message"}';
const replacementPlaceholder = 'placeholder={isSpamLocked ? "⚠️ Sending disabled. Stop spamming!" : "Message"}';

if (content.includes(targetPlaceholder)) {
  content = content.replace(targetPlaceholder, replacementPlaceholder);
  console.log("Textarea placeholder set to 'Message'!");
}

// 7. Overhaul send button color
const targetSendButton = `                    className="size-11 rounded-full shadow-md bg-primary hover:bg-primary/95 text-primary-foreground transition-all hover:scale-105 active:scale-95 disabled:opacity-50 flex items-center justify-center shrink-0"`;
const replacementSendButton = `                    className="size-11 rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.15)] bg-[#2481cc] hover:bg-[#2072b4] dark:bg-[#2b5278] dark:hover:bg-[#244263] text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-50 flex items-center justify-center shrink-0 border-0"`;

if (content.includes(targetSendButton)) {
  content = content.replace(targetSendButton, replacementSendButton);
  console.log("Send button styling set to Telegram blue!");
}

// 8. Add dynamic date grouping headers inside message loop
const targetMessageMapper = `                return filtered.map((msg, index) => (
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
                ));`;

const replacementMessageMapper = `                const elements: React.ReactNode[] = [];
                let lastDateStr = "";

                filtered.forEach((msg, index) => {
                  const date = new Date(msg.timestamp);
                  const dateStr = date.toLocaleDateString([], { month: "long", day: "numeric" });
                  
                  if (dateStr !== lastDateStr) {
                    lastDateStr = dateStr;
                    elements.push(
                      <div key={\`date-\${msg.id}\`} className="flex justify-center my-3 select-none pointer-events-none">
                        <span className="text-[11px] font-semibold bg-black/10 dark:bg-zinc-800/40 text-zinc-800 dark:text-zinc-200 px-3.5 py-0.5 rounded-full backdrop-blur-xs tracking-wide">
                          {dateStr}
                        </span>
                      </div>
                    );
                  }

                  elements.push(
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
                  );
                });

                return elements;`;

if (content.includes(targetMessageMapper)) {
  content = content.replace(targetMessageMapper, replacementMessageMapper);
  console.log("Message loop updated with date-grouping header logic!");
} else {
  console.error("Target message mapper loop not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-conversation-view.tsx overhaul complete!");
