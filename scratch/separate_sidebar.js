const fs = require('fs');
const path = require('path');

const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8');

// Replace the integrated single Left Sidebar Card block with two separated columns
const targetBlock = `        {/* Unified Left Sidebar Card (Navbar + Tab Lists) */}
        <div className="hidden md:flex w-[400px] shrink-0 h-full rounded-[24px] border border-border/20 bg-background/65 dark:bg-zinc-950/60 backdrop-blur-md overflow-hidden">
          {/* Integrated Left Navbar Column */}
          <div className="w-[76px] shrink-0 h-full border-r border-border/10 bg-black/[0.015] dark:bg-white/[0.01]">
            <LeftNavbar
              currentUser={user}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              onLogout={handleEndSession}
              totalUnreadCount={0}
            />
          </div>

          {/* Integrated Tab Content Sidebar (Chats, Discover, or Settings) */}
          <div className="flex-1 min-w-0 h-full">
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
        </div>`;

const replacementBlock = `        {/* Column 1: Left Navigation Bar (Desktop) */}
        <div className="hidden md:block w-[76px] xl:w-[240px] shrink-0 h-full rounded-[24px] border border-border/20 bg-background/65 dark:bg-zinc-950/60 backdrop-blur-md overflow-hidden">
          <LeftNavbar
            currentUser={user}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onLogout={handleEndSession}
            totalUnreadCount={0}
          />
        </div>

        {/* Column 2: Middle Sidebar (Chats, Discover, Settings) */}
        <div className="hidden md:block w-80 shrink-0 h-full rounded-[24px] border border-border/20 bg-background/65 dark:bg-zinc-950/60 backdrop-blur-md overflow-hidden">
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
        </div>`;

// Normalize endings for match safety
const cleanBlockStr = (s) => s.replace(/\r\n/g, '\n').trim();
const normalizedTarget = cleanBlockStr(targetBlock);
const normalizedContent = pageContent.replace(/\r\n/g, '\n');

if (normalizedContent.includes(normalizedTarget)) {
  const result = normalizedContent.replace(normalizedTarget, replacementBlock.replace(/\r\n/g, '\n'));
  fs.writeFileSync(pagePath, result.replace(/\n/g, '\r\n'), 'utf8');
  console.log("page.tsx separated columns applied successfully!");
} else {
  console.error("Could not find the target block in page.tsx!");
}
