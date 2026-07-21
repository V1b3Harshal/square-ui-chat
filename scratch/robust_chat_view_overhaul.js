const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let content = fs.readFileSync(viewPath, 'utf8');

// 1. Normalize line endings to LF
content = content.replace(/\r\n/g, '\n');

// 2. Add ChatRightPanel import if not present
if (!content.includes('import { ChatRightPanel }')) {
  content = content.replace(
    'import { useState, useRef, useEffect, useMemo, useCallback } from "react";',
    'import { useState, useRef, useEffect, useMemo, useCallback } from "react";\nimport { ChatRightPanel } from "@/components/chat/chat-right-panel";'
  );
  console.log("Injected ChatRightPanel import.");
}

// 3. Inject new icons to lucide-react import
const lucideRegex = /import\s*\{\s*([^}]+)\s*\}\s*from\s*"lucide-react";/;
const lucideMatch = content.match(lucideRegex);
if (lucideMatch) {
  const currentIcons = lucideMatch[1];
  const newIcons = "MoreVertical, Bell, BellOff, Ban, UserCheck";
  if (!currentIcons.includes("MoreVertical")) {
    const updatedIcons = currentIcons.trim().replace(/,?\s*$/, `, ${newIcons}`);
    content = content.replace(lucideRegex, `import { ${updatedIcons} } from "lucide-react";`);
    console.log("Updated lucide-react icons.");
  }
}

// 4. Inject props into interface
const interfaceRegex = /export\s+interface\s+ChatConversationViewProps\s*\{([\s\S]*?)\}/;
const interfaceMatch = content.match(interfaceRegex);
if (interfaceMatch) {
  let body = interfaceMatch[1];
  if (!body.includes("currentUser")) {
    body = body + "\n  currentUser: any;\n  onDeleteChat?: () => void;";
    content = content.replace(interfaceRegex, `export interface ChatConversationViewProps {${body}}`);
    console.log("Injected props to interface.");
  }
}

// 5. Destructure props in function parameter list
const funcHeaderRegex = /export\s+function\s+ChatConversationView\s*\(\{([\s\S]*?)\}\s*:\s*ChatConversationViewProps\s*\)/;
const funcHeaderMatch = content.match(funcHeaderRegex);
if (funcHeaderMatch) {
  let params = funcHeaderMatch[1];
  if (!params.includes("currentUser")) {
    params = params.trim() + ",\n  currentUser,\n  onDeleteChat";
    content = content.replace(funcHeaderRegex, `export function ChatConversationView({\n  ${params}\n}: ChatConversationViewProps)`);
    console.log("Destructured props in function parameters.");
  }
}

// 6. Inject State Variables & Effects
const componentStartRegex = /(export\s+function\s+ChatConversationView\s*\(\{[\s\S]*?\}\s*:\s*ChatConversationViewProps\s*\)\s*\{)/;
const stateCode = `
  // Persisted block/mute states per recipient
  const [isMuted, setIsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [showMobileContactInfo, setShowMobileContactInfo] = useState(false);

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
  };
`;

if (!content.includes("showMobileContactInfo")) {
  content = content.replace(componentStartRegex, `$1${stateCode}`);
  console.log("Injected State Variables & Effects.");
}

// 7. Inject Actions Menu next to Close Button in floating header
const actionsMenuHtml = `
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
          </div>
`;

if (!content.includes("More options")) {
  content = content.replace(
    'title="Close conversation"\n          >\n            <XIcon className="size-4 text-muted-foreground" />\n          </Button>',
    `title="Close conversation"\n          >\n            <XIcon className="size-4 text-muted-foreground" />\n          </Button>\n${actionsMenuHtml}`
  );
  console.log("Injected Actions Menu.");
}

// 8. Inject Header Clickable Wrapper
if (!content.includes("setShowMobileContactInfo(true)")) {
  const fullHeaderAreaRegex = /<Avatar className="size-9 border border-border shrink-0">([\s\S]*?)<\/div>\s*<\/div>/;
  const headerMatch = content.match(fullHeaderAreaRegex);
  if (headerMatch) {
    const matchedText = headerMatch[0];
    content = content.replace(
      matchedText,
      `<div \n            onClick={() => setShowMobileContactInfo(true)}\n            className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer hover:opacity-85 transition-opacity"\n          >\n            ${matchedText}\n          </div>`
    );
    console.log("Injected Header Clickable Wrapper.");
  } else {
    console.error("Failed to match full header area!");
  }
}

// 9. Inject Block Banner
if (!content.includes("🚫 You have blocked this contact.")) {
  content = content.replace(
    '          ) : (',
    `          ) : isBlocked ? (
            <div className="rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200">
              <span>🚫 You have blocked this contact.</span>
              <button 
                onClick={handleToggleBlock}
                className="text-primary hover:underline font-bold transition-all ml-1"
              >
                Unblock
              </button>
            </div>
          ) : (`
  );
  console.log("Injected Block Banner.");
}

// 10. Inject Mobile Contact Info Drawer before end of component
const finalCloseTags = '\n    </div>\n  );\n}';
const drawerHtml = `
      {/* Mobile Contact Info Drawer */}
      {showMobileContactInfo && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:hidden animate-in fade-in duration-200">
          <div className="fixed inset-0" onClick={() => setShowMobileContactInfo(false)} />
          <div className="relative w-full max-h-[85vh] bg-background rounded-t-[32px] border-t border-border/20 flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-250 z-50 shadow-2xl">
            <div className="w-12 h-1.5 bg-muted-foreground/35 rounded-full mx-auto my-3 shrink-0" />
            <div className="flex-1 overflow-y-auto px-4 pb-6">
              <ChatRightPanel
                currentUser={currentUser}
                recipient={recipient}
                messages={messages}
                onLogout={() => {}}
              />
            </div>
          </div>
        </div>
      )}
`;

if (!content.includes("showMobileContactInfo && (")) {
  content = content.replace(finalCloseTags, `${drawerHtml}\n    </div>\n  );\n}`);
  console.log("Injected Mobile Contact Info Drawer.");
}

// Save back with CRLF line endings
fs.writeFileSync(viewPath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Successfully overhaled chat conversation view component!");
