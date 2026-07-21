const fs = require('fs');
const path = require('path');

// 1. Update components/chat/chat-right-panel.tsx
const rightPanelPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-right-panel.tsx';
let rightPanelContent = fs.readFileSync(rightPanelPath, 'utf8').replace(/\r\n/g, '\n');

// Import MessageSquare
rightPanelContent = rightPanelContent.replace(
  `Settings, User, ShieldAlert`,
  `Settings, User, ShieldAlert, MessageSquare`
);

// Add onStartChat to interface
rightPanelContent = rightPanelContent.replace(
  `  onLogout?: () => void;`,
  `  onLogout?: () => void;\n  onStartChat?: (user: any) => void;`
);

// Destructure onStartChat
rightPanelContent = rightPanelContent.replace(
  `  onLogout\n}: ChatRightPanelProps) {`,
  `  onLogout,\n  onStartChat\n}: ChatRightPanelProps) {`
);

// Inject Message button in user info card
const targetUserInfoCard = `              {recipient.role && (
                <span className="mt-2 px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-primary/10 text-primary uppercase tracking-wider">
                  {recipient.role}
                </span>
              )}
            </div>`;

const replacementUserInfoCard = `              {recipient.role && (
                <span className="mt-2 px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-primary/10 text-primary uppercase tracking-wider">
                  {recipient.role}
                </span>
              )}
              {onStartChat && (
                <button
                  onClick={() => onStartChat(recipient)}
                  className="w-full py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/95 transition-all active:scale-[0.98] font-bold text-[11px] flex items-center justify-center gap-1.5 mt-3.5 shadow-sm"
                >
                  <MessageSquare className="size-3.5" />
                  Message
                </button>
              )}
            </div>`;

if (rightPanelContent.includes(targetUserInfoCard)) {
  rightPanelContent = rightPanelContent.replace(targetUserInfoCard, replacementUserInfoCard);
  console.log("Injected message button inside right panel card.");
} else {
  console.error("Target user info card in right panel not found!");
}

fs.writeFileSync(rightPanelPath, rightPanelContent.replace(/\n/g, '\r\n'), 'utf8');


// 2. Update components/chat/discover-sidebar.tsx
const discoverPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\discover-sidebar.tsx';
let discoverContent = fs.readFileSync(discoverPath, 'utf8').replace(/\r\n/g, '\n');

// Add onSelectProfile to props interface
discoverContent = discoverContent.replace(
  `  onStartChat: (user: UserProfile) => Promise<void>;`,
  `  onStartChat: (user: UserProfile) => Promise<void>;\n  onSelectProfile?: (user: UserProfile) => void;`
);

// Destructure onSelectProfile
discoverContent = discoverContent.replace(
  `  onStartChat\n}: DiscoverSidebarProps) {`,
  `  onStartChat,\n  onSelectProfile\n}: DiscoverSidebarProps) {`
);

// Bind onClick for row details
const targetDiscoverRow = `              <div className="flex items-center gap-3 min-w-0">`;
const replacementDiscoverRow = `              <div \n                onClick={() => onSelectProfile?.(profile)}\n                className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer hover:opacity-80 transition-opacity"\n              >`;

if (discoverContent.includes(targetDiscoverRow)) {
  discoverContent = discoverContent.replace(targetDiscoverRow, replacementDiscoverRow);
  console.log("Discover row profile click trigger added.");
} else {
  console.error("Target discover row not found!");
}

fs.writeFileSync(discoverPath, discoverContent.replace(/\n/g, '\r\n'), 'utf8');


// 3. Update components/chat/chat-conversation-view.tsx
const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let viewContent = fs.readFileSync(viewPath, 'utf8').replace(/\r\n/g, '\n');

// Remove showMobileContactInfo, drawer block, and restore onViewProfile
// Replace onViewProfile prop in interface
viewContent = viewContent.replace(
  `  currentUser: any;\n  onDeleteChat?: () => void;`,
  `  currentUser: any;\n  onDeleteChat?: () => void;\n  onViewProfile?: (user: any) => void;`
);

// Destructure onViewProfile
viewContent = viewContent.replace(
  `  currentUser,\n  recipient,\n  onDeleteMessage,`,
  `  currentUser,\n  recipient,\n  onDeleteMessage,\n  onViewProfile,`
);

// Replace header onClick trigger
viewContent = viewContent.replace(
  `onClick={() => setShowMobileContactInfo(true)}`,
  `onClick={() => onViewProfile?.(recipient)}`
);

// Remove the local state variables and effects for showMobileContactInfo
const targetStatesCode = `  // Persisted block/mute states per recipient
  const [isMuted, setIsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [showMobileContactInfo, setShowMobileContactInfo] = useState(false);`;

const replacementStatesCode = `  // Persisted block/mute states per recipient
  const [isMuted, setIsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);`;

if (viewContent.includes(targetStatesCode)) {
  viewContent = viewContent.replace(targetStatesCode, replacementStatesCode);
  console.log("Local mobile contact drawer state removed.");
} else {
  console.error("Local mobile drawer states block not found!");
}

// Remove the mobile drawer rendering block near the end of the file
const targetDrawerBlock = `      {/* Mobile Contact Info Drawer */}
      {showMobileContactInfo && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:hidden animate-in fade-in duration-200">
          <div className="fixed inset-0" onClick={() => setShowMobileContactInfo(false)} />
          <div className="relative w-full max-h-[85vh] bg-background rounded-t-[32px] border-t border-border/20 flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-250 z-50 shadow-2xl">
            <div className="w-12 h-1.5 bg-muted-foreground/35 rounded-full mx-auto my-3 shrink-0" />
            <div className="flex-1 overflow-y-auto px-4 pb-6">
              <ChatRightPanel
                currentUser={currentUser}
                recipient={recipient as any}
                messages={messages}
                onLogout={() => {}}
              />
            </div>
          </div>
        </div>
      )}`;

const normDrawerBlock = targetDrawerBlock.replace(/\r\n/g, '\n').trim();
if (viewContent.includes(normDrawerBlock)) {
  viewContent = viewContent.replace(normDrawerBlock, '');
  console.log("Mobile bottom sheet drawer markup removed.");
} else {
  console.error("Target mobile contact drawer markup not found!");
}

fs.writeFileSync(viewPath, viewContent.replace(/\n/g, '\r\n'), 'utf8');


// 4. Update components/chat/chat-main.tsx
const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let mainContent = fs.readFileSync(mainPath, 'utf8').replace(/\r\n/g, '\n');

// Add onViewProfile to ChatMainProps interface
mainContent = mainContent.replace(
  `  onLogout: () => void;`,
  `  onLogout: () => void;\n  onViewProfile?: (user: any) => void;`
);

// Destructure onViewProfile
mainContent = mainContent.replace(
  `  onLogout,\n  onMenuClick,`,
  `  onLogout,\n  onViewProfile,\n  onMenuClick,`
);

// Pass to ChatConversationView
mainContent = mainContent.replace(
  `              onDeleteChat={handleDeleteChat}`,
  `              onDeleteChat={handleDeleteChat}\n              onViewProfile={onViewProfile}`
);

fs.writeFileSync(mainPath, mainContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-main.tsx updated with onViewProfile callback!");
