const fs = require('fs');
const path = require('path');

const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8');

// 1. Update imports
pageContent = pageContent.replace(
  `import { Sheet, SheetContent } from "@/components/ui/sheet";`,
  `import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";`
);

pageContent = pageContent.replace(
  `import { MenuIcon } from "lucide-react";`,
  `import { MenuIcon, MessageSquare, Compass, Settings } from "lucide-react";`
);

// 2. Remove the sliding mobile sheet drawer block
const targetSheet = `        {/* Sliding drawer sidebar for mobile (defaulting to chats sidebar) */}
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent
            side="left"
            className="w-72 p-0 border-none [&>button]:hidden z-50"
          >
            <ChatSidebar 
              sessionToken={sessionToken}
              currentUser={user}
              activeConversationId={activeConversationId}
              onSelectConversation={(id, recipient) => {
                setActiveConversationId(id);
                setActiveRecipient(recipient);
                setSidebarOpen(false);
              }}
              onLogout={handleEndSession}
              onOpenStory={setStoryRecipient}
            />
          </SheetContent>
        </Sheet>`;

// 3. Replace the Columns 3 & 4 Main Chat Area block
const targetChatArea = `        {/* Columns 3 & 4: Main Chat Area */}
        <div className="flex-grow flex-1 min-w-0 flex flex-col overflow-hidden relative h-full">
          
          {/* Mobile Header (Only visible if sidebar open button is needed) */}
          <div className="flex md:hidden items-center justify-between border-b border-border px-4 h-14 bg-background z-20">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setSidebarOpen(true)}
            >
              <MenuIcon className="size-5" />
            </Button>
            
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-muted-foreground mr-1">@{user.username}</span>
              <ThemeToggle />
            </div>
          </div>

          <div className="flex-1 overflow-hidden relative flex flex-col h-full">
            <ChatMain 
              sessionToken={sessionToken}
              currentUser={user}
              conversationId={activeConversationId}
              recipient={activeRecipient}
              onLogout={handleEndSession}
              onMenuClick={() => setSidebarOpen(true)}
              onCloseChat={() => {
                setActiveConversationId(null);
                setActiveRecipient(null);
              }}
            />
          </div>
        </div>`;

const replacementChatArea = `        {/* Columns 3 & 4: Main Chat Area / Mobile Tab Navigation */}
        <div className="flex-grow flex-1 min-w-0 flex flex-col overflow-hidden relative h-full">
          
          {/* Mobile Unified Header (Visible only when no conversation is active) */}
          {!activeConversationId && (
            <div className="flex md:hidden items-center justify-between border-b border-border/40 px-4 h-14 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md z-30 shrink-0">
              <span className="text-sm font-extrabold tracking-wider font-mono uppercase text-foreground">
                {activeTab === "chats" && "Chats"}
                {activeTab === "discover" && "Discover"}
                {activeTab === "settings" && "Settings"}
              </span>
              <div className="flex items-center gap-2">
                <Avatar className="size-7 border border-border">
                  {user.pfpUrl ? (
                    <AvatarImage src={user.pfpUrl} alt={user.name} />
                  ) : null}
                  <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                    {user.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <ThemeToggle />
              </div>
            </div>
          )}

          <div className="flex-1 overflow-hidden relative flex flex-col h-full">
            {/* Mobile-specific view rendering */}
            <div className="flex-1 h-full md:hidden">
              {!activeConversationId ? (
                <div className="h-full overflow-hidden">
                  {activeTab === "chats" && (
                    <ChatSidebar 
                      sessionToken={sessionToken}
                      currentUser={user}
                      activeConversationId={activeConversationId}
                      onSelectConversation={(id, recipient) => {
                        setActiveConversationId(id);
                        setActiveRecipient(recipient);
                      }}
                      onLogout={handleEndSession}
                      onOpenStory={setStoryRecipient}
                    />
                  )}

                  {activeTab === "discover" && (
                    <DiscoverSidebar
                      sessionToken={sessionToken}
                      onStartChat={async (targetUser) => {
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
                            setActiveRecipient(targetUser);
                            setActiveTab("chats");
                          }
                        } catch (err) {
                          console.error(err);
                        }
                      }}
                    />
                  )}

                  {activeTab === "settings" && (
                    <ChatRightPanel
                      currentUser={user}
                      recipient={null}
                      messages={[]}
                      onLogout={handleEndSession}
                    />
                  )}
                </div>
              ) : (
                <ChatMain 
                  sessionToken={sessionToken}
                  currentUser={user}
                  conversationId={activeConversationId}
                  recipient={activeRecipient}
                  onLogout={handleEndSession}
                  onMenuClick={() => {}}
                  onCloseChat={() => {
                    setActiveConversationId(null);
                    setActiveRecipient(null);
                  }}
                />
              )}
            </div>

            {/* Desktop-specific view rendering */}
            <div className="hidden md:flex flex-col flex-1 h-full">
              <ChatMain 
                sessionToken={sessionToken}
                currentUser={user}
                conversationId={activeConversationId}
                recipient={activeRecipient}
                onLogout={handleEndSession}
                onMenuClick={() => {}}
                onCloseChat={() => {
                  setActiveConversationId(null);
                  setActiveRecipient(null);
                }}
              />
            </div>
          </div>

          {/* Mobile Bottom Navigation Bar (Visible only when no conversation is active) */}
          {!activeConversationId && (
            <div className="flex md:hidden items-center justify-around border-t border-border/40 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md h-16 shrink-0 z-30">
              <button
                onClick={() => setActiveTab("chats")}
                className={cn(
                  "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all",
                  activeTab === "chats" ? "text-primary" : "text-muted-foreground"
                )}
              >
                <MessageSquare className="size-5" />
                <span className="text-[10px] font-semibold">Chats</span>
              </button>
              <button
                onClick={() => setActiveTab("discover")}
                className={cn(
                  "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all",
                  activeTab === "discover" ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Compass className="size-5" />
                <span className="text-[10px] font-semibold">Discover</span>
              </button>
              <button
                onClick={() => setActiveTab("settings")}
                className={cn(
                  "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all",
                  activeTab === "settings" ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Settings className="size-5" />
                <span className="text-[10px] font-semibold">Settings</span>
              </button>
            </div>
          )}
        </div>`;

// Apply page padding offset wrapper adjustments
pageContent = pageContent.replace(
  `    <div 
      className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-tr from-slate-100 via-zinc-200 to-indigo-100 dark:from-zinc-950 dark:via-slate-900 dark:to-zinc-950 p-0 md:p-4 select-none"
      style={{ height: "var(--visual-height, 100vh)" }}
    >`,
  `    <div 
      className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-tr from-slate-100 via-zinc-200 to-indigo-100 dark:from-zinc-950 dark:via-slate-900 dark:to-zinc-950 p-0 md:p-4"
      style={{ height: "var(--visual-height, 100vh)" }}
    >`
);

// Apply glassmorphic wrapper container adjustments
pageContent = pageContent.replace(
  `      {/* Floating Desktop Frame Wrapper */}
      <div className="flex flex-1 overflow-hidden bg-transparent md:bg-white/10 md:dark:bg-zinc-950/20 md:backdrop-blur-lg md:border md:border-border/15 md:rounded-[32px] md:p-3 md:gap-3 max-w-[1520px] w-full mx-auto justify-center">`,
  `      {/* Floating Desktop Frame Wrapper */}
      <div className="flex flex-1 overflow-hidden bg-transparent md:bg-white/10 md:dark:bg-zinc-950/20 md:backdrop-blur-lg md:border md:border-border/15 md:rounded-[32px] md:p-3 md:gap-3 max-w-[1520px] w-full mx-auto justify-center select-none">`
);

const cleanNormalized = (s) => s.replace(/\r\n/g, '\n').trim();
const normalizedTargetSheet = cleanNormalized(targetSheet);
const normalizedTargetChatArea = cleanNormalized(targetChatArea);
let contentNorm = pageContent.replace(/\r\n/g, '\n');

if (contentNorm.includes(normalizedTargetSheet)) {
  contentNorm = contentNorm.replace(normalizedTargetSheet, '');
  console.log("Sheet block replaced!");
} else {
  console.error("Target sheet block not found!");
}

if (contentNorm.includes(normalizedTargetChatArea)) {
  contentNorm = contentNorm.replace(normalizedTargetChatArea, replacementChatArea.replace(/\r\n/g, '\n'));
  console.log("Chat area block replaced!");
} else {
  console.error("Target chat area block not found!");
}

fs.writeFileSync(pagePath, contentNorm.replace(/\n/g, '\r\n'), 'utf8');
console.log("page.tsx mobile navigation overhaul applied!");
