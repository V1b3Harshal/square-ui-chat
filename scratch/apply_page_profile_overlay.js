const fs = require('fs');
const path = require('path');

const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8').replace(/\r\n/g, '\n');

// 1. Update imports
pageContent = pageContent.replace(
  `import { MenuIcon, MessageSquare, Compass, Settings } from "lucide-react";`,
  `import { MenuIcon, MessageSquare, Compass, Settings, ArrowLeft, XIcon } from "lucide-react";`
);

// 2. Inject state
pageContent = pageContent.replace(
  `  const [sessionToken, setSessionToken] = useState<string | null>(null);`,
  `  const [sessionToken, setSessionToken] = useState<string | null>(null);\n  const [viewingProfileUser, setViewingProfileUser] = useState<UserProfile | null>(null);`
);

// 3. Inject onSelectProfile in DiscoverSidebar
pageContent = pageContent.replace(
  `                  {activeTab === "discover" && (
                    <DiscoverSidebar
                      sessionToken={sessionToken}
                      onStartChat={async (targetUser) => {`,
  `                  {activeTab === "discover" && (
                    <DiscoverSidebar
                      sessionToken={sessionToken}
                      onSelectProfile={setViewingProfileUser}
                      onStartChat={async (targetUser) => {`
);

// 4. Inject onViewProfile in ChatMain (mobile)
pageContent = pageContent.replace(
  `              ) : (
                <ChatMain 
                  sessionToken={sessionToken}
                  currentUser={user}
                  conversationId={activeConversationId}
                  recipient={activeRecipient}
                  onLogout={handleEndSession}
                  onMenuClick={() => {}}`,
  `              ) : (
                <ChatMain 
                  sessionToken={sessionToken}
                  currentUser={user}
                  conversationId={activeConversationId}
                  recipient={activeRecipient}
                  onLogout={handleEndSession}
                  onMenuClick={() => {}}
                  onViewProfile={setViewingProfileUser}`
);

// 5. Inject onViewProfile in ChatMain (desktop)
pageContent = pageContent.replace(
  `            {/* Desktop-specific view rendering */}
            <div className="hidden md:flex flex-col flex-1 h-full">
              <ChatMain 
                sessionToken={sessionToken}
                currentUser={user}
                conversationId={activeConversationId}
                recipient={activeRecipient}
                onLogout={handleEndSession}
                onMenuClick={() => {}}`,
  `            {/* Desktop-specific view rendering */}
            <div className="hidden md:flex flex-col flex-1 h-full">
              <ChatMain 
                sessionToken={sessionToken}
                currentUser={user}
                conversationId={activeConversationId}
                recipient={activeRecipient}
                onLogout={handleEndSession}
                onMenuClick={() => {}}
                onViewProfile={setViewingProfileUser}`
);

// 6. Inject Full Screen Profile Overlay Modal block at the very end (before the final closing div tag)
const overlayHtml = `      {/* Standalone Full-Screen Profile Details Dialog (stretched on mobile, centered card on desktop) */}
      {viewingProfileUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setViewingProfileUser(null)} />
          <div className="relative w-full h-full md:h-auto md:max-h-[85vh] md:max-w-[460px] bg-background dark:bg-zinc-950 md:rounded-[32px] md:border border-border/20 flex flex-col overflow-hidden animate-in slide-in-from-bottom md:zoom-in-95 duration-200 shadow-2xl z-50">
            
            {/* Overlay Header */}
            <div className="h-14 border-b border-border/20 px-4 flex items-center justify-between shrink-0">
              <span className="font-extrabold text-sm tracking-wider font-mono uppercase text-foreground">
                Profile Details
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setViewingProfileUser(null)}
                className="size-9 rounded-full bg-secondary/50 hover:bg-muted text-muted-foreground transition-all shrink-0"
                title="Close"
              >
                <XIcon className="size-4" />
              </Button>
            </div>

            {/* Profile Content Body */}
            <div className="flex-1 overflow-y-auto px-4 pb-6">
              <ChatRightPanel
                currentUser={user}
                recipient={viewingProfileUser}
                messages={[]}
                onLogout={() => {}}
                onStartChat={async (targetUser) => {
                  setViewingProfileUser(null);
                  try {
                    const res = await fetch("/api/chat/conversations", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        Authorization: \`Bearer \${sessionToken}\`,
                      },
                      body: JSON.stringify({ recipientId: targetUser.id }),
                    });
                    if (res.ok) {
                      const data = await res.json();
                      setActiveConversationId(data.conversationId);
                      setActiveRecipient(targetUser as any);
                      setActiveTab("chats");
                    }
                  } catch (err) {
                    console.error(err);
                  }
                }}
              />
            </div>
          </div>
        </div>
      )}`;

// Inject before StoryViewer block or end of return
pageContent = pageContent.replace(
  `      {/* Fullscreen Instagram-style Story Viewer Modal */}`,
  `      ${overlayHtml}\n\n      {/* Fullscreen Instagram-style Story Viewer Modal */}`
);

fs.writeFileSync(pagePath, pageContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("page.tsx updated with profile details overlay modal successfully!");
