const fs = require('fs');
const path = require('path');

const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8').replace(/\r\n/g, '\n');

// 1. Update imports
pageContent = pageContent.replace(
  `import { MenuIcon, MessageSquare, Compass, Settings, ArrowLeft, XIcon } from "lucide-react";`,
  `import { MenuIcon, MessageSquare, Compass, Settings, ArrowLeft, XIcon, Users } from "lucide-react";`
);
pageContent = pageContent.replace(
  `import { DiscoverSidebar } from "@/components/chat/discover-sidebar";`,
  `import { DiscoverSidebar } from "@/components/chat/discover-sidebar";\nimport { ContactsSidebar } from "@/components/chat/contacts-sidebar";`
);

// 2. Expand activeTab state type definition
pageContent = pageContent.replace(
  `const [activeTab, setActiveTab] = useState<"chats" | "discover" | "settings">("chats");`,
  `const [activeTab, setActiveTab] = useState<"chats" | "contacts" | "discover" | "settings">("chats");`
);

// 3. Inject ContactsSidebar inside Column 2 (desktop)
const targetCol2 = `          {activeTab === "discover" && (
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
          )}`;

const replacementCol2 = `          {activeTab === "contacts" && (
            <ContactsSidebar
              sessionToken={sessionToken}
              onSelectProfile={setViewingProfileUser}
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
                    setActiveRecipient(targetUser as any);
                    setActiveTab("chats");
                  }
                } catch (err) {
                  console.error(err);
                }
              }}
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
          )}`;

if (pageContent.includes(targetCol2)) {
  pageContent = pageContent.replace(targetCol2, replacementCol2);
  console.log("ContactsSidebar added to desktop Column 2.");
} else {
  console.error("Target desktop Column 2 DiscoverSidebar block not found!");
}

// 4. Inject ContactsSidebar inside Column 3 & 4 (mobile view tabs)
const targetMobileTabs = `                  {activeTab === "discover" && (
                    <DiscoverSidebar
                      sessionToken={sessionToken}
                      onSelectProfile={setViewingProfileUser}
                      onStartChat={async (targetUser) => {`;

const replacementMobileTabs = `                  {activeTab === "contacts" && (
                    <ContactsSidebar
                      sessionToken={sessionToken}
                      onSelectProfile={setViewingProfileUser}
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
                            setActiveRecipient(targetUser as any);
                            setActiveTab("chats");
                          }
                        } catch (err) {
                          console.error(err);
                        }
                      }}
                    />
                  )}

                  {activeTab === "discover" && (
                    <DiscoverSidebar
                      sessionToken={sessionToken}
                      onSelectProfile={setViewingProfileUser}
                      onStartChat={async (targetUser) => {`;

if (pageContent.includes(targetMobileTabs)) {
  pageContent = pageContent.replace(targetMobileTabs, replacementMobileTabs);
  console.log("ContactsSidebar added to mobile view.");
} else {
  console.error("Target mobile view DiscoverSidebar block not found!");
}

// 5. Inject Contacts header title mapping
pageContent = pageContent.replace(
  `{activeTab === "settings" && "Settings"}`,
  `{activeTab === "contacts" && "Contacts"}\n                {activeTab === "settings" && "Settings"}`
);

// 6. Inject Contacts tab in Mobile Bottom Navigation Bar
const targetBottomNav = `          {/* Mobile Bottom Navigation Bar (Visible only when no conversation is active) */}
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
              </button>`;

const replacementBottomNav = `          {/* Mobile Bottom Navigation Bar (Visible only when no conversation is active) */}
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
                onClick={() => setActiveTab("contacts")}
                className={cn(
                  "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all",
                  activeTab === "contacts" ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Users className="size-5" />
                <span className="text-[10px] font-semibold">Contacts</span>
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
              </button>`;

if (pageContent.includes(targetBottomNav)) {
  pageContent = pageContent.replace(targetBottomNav, replacementBottomNav);
  console.log("Contacts tab added to bottom navigation dock.");
} else {
  console.error("Target mobile bottom dock block not found!");
}

fs.writeFileSync(pagePath, pageContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("page.tsx updated successfully!");
