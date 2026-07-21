const fs = require('fs');
const path = require('path');

// 1. Update chat-conversation-view.tsx
const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let viewContent = fs.readFileSync(viewPath, 'utf8');

// Add ChatRightPanel import
viewContent = viewContent.replace(
  `import { useState, useRef, useEffect, useMemo, useCallback } from "react";`,
  `import { useState, useRef, useEffect, useMemo, useCallback } from "react";\nimport { ChatRightPanel } from "@/components/chat/chat-right-panel";`
);

// Add currentUser to props interface
viewContent = viewContent.replace(
  `  recipient: { id: string; username: string; name: string; pfpUrl: string | null; bio: string | null };`,
  `  currentUser: any;\n  recipient: { id: string; username: string; name: string; pfpUrl: string | null; bio: string | null };`
);

// Destructure currentUser from parameters
viewContent = viewContent.replace(
  `  recipient,\n  onDeleteMessage,`,
  `  currentUser,\n  recipient,\n  onDeleteMessage,`
);

// Inject showMobileContactInfo state
viewContent = viewContent.replace(
  `  const [showActionMenu, setShowActionMenu] = useState(false);`,
  `  const [showActionMenu, setShowActionMenu] = useState(false);\n  const [showMobileContactInfo, setShowMobileContactInfo] = useState(false);`
);

// Wrap header contents in a clickable div to trigger mobile details panel
const targetHeader = `          <Avatar className="size-9 border border-border/30 shrink-0">
            {recipient.pfpUrl ? (
              <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
            ) : (
              <AvatarFallback className="text-xs bg-primary/10 text-primary font-bold">
                {recipient.name.slice(0, 2)}
              </AvatarFallback>
            )}
          </Avatar>

          <div className="flex flex-col min-w-0 text-left">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-xs text-foreground truncate">{recipient.name}</span>
              {adminLastSeen && Date.now() - adminLastSeen < 30000 && (
                <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
              )}
            </div>
            <span className="text-[10px] text-muted-foreground truncate">
              {adminLastSeen && Date.now() - adminLastSeen >= 30000
                ? \`Active \${formatLastSeen(adminLastSeen)}\`
                : \`@\${recipient.username}\`}
            </span>
          </div>`;

const replacementHeader = `          <div 
            onClick={() => setShowMobileContactInfo(true)}
            className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer hover:opacity-85 transition-opacity"
          >
            <Avatar className="size-9 border border-border/30 shrink-0">
              {recipient.pfpUrl ? (
                <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
              ) : (
                <AvatarFallback className="text-xs bg-primary/10 text-primary font-bold">
                  {recipient.name.slice(0, 2)}
                </AvatarFallback>
              )}
            </Avatar>

            <div className="flex flex-col min-w-0 text-left">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-xs text-foreground truncate">{recipient.name}</span>
                {adminLastSeen && Date.now() - adminLastSeen < 30000 && (
                  <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
                )}
              </div>
              <span className="text-[10px] text-muted-foreground truncate">
                {adminLastSeen && Date.now() - adminLastSeen >= 30000
                  ? \`Active \${formatLastSeen(adminLastSeen)}\`
                  : \`@\${recipient.username}\`}
              </span>
            </div>
          </div>`;

let normView = viewContent.replace(/\r\n/g, '\n');
const normHeader = targetHeader.replace(/\r\n/g, '\n');
const normRepHeader = replacementHeader.replace(/\r\n/g, '\n');

if (normView.includes(normHeader)) {
  normView = normView.replace(normHeader, normRepHeader);
  console.log("Header clickable wrapper injected!");
} else {
  console.error("Target header wrapper block not found!");
}

// Add Mobile Contact Info Drawer before the closing div (around lines 1170+)
const drawerHtml = `      {/* Mobile Contact Info Drawer */}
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
      )}`;

// We can append this right before the final `</div>` at the end of the return statement
const finalCloseTags = `        </div>
      </div>
    </div>
  );
}`;

const finalReplacement = `        </div>
      </div>
\n${drawerHtml}\n    </div>
  );
}`;

const normFinalCloseTags = finalCloseTags.replace(/\r\n/g, '\n');
const normFinalReplacement = finalReplacement.replace(/\r\n/g, '\n');

if (normView.includes(normFinalCloseTags)) {
  normView = normView.replace(normFinalCloseTags, normFinalReplacement);
  console.log("Mobile contact drawer injected!");
} else {
  console.error("Target closing tags for drawer not found!");
}

fs.writeFileSync(viewPath, normView.replace(/\n/g, '\r\n'), 'utf8');

// 2. Update chat-main.tsx
const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let mainContent = fs.readFileSync(mainPath, 'utf8');

mainContent = mainContent.replace(
  `<ChatConversationView\n              messages={messages}`,
  `<ChatConversationView\n              currentUser={currentUser}\n              messages={messages}`
);

fs.writeFileSync(mainPath, mainContent, 'utf8');
console.log("chat-main.tsx updated successfully!");
