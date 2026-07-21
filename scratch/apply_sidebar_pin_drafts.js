const fs = require('fs');
const path = require('path');

const sidebarPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-sidebar.tsx';
let content = fs.readFileSync(sidebarPath, 'utf8').replace(/\r\n/g, '\n');

// 1. Update Imports
content = content.replace(
  '  Loader2 \n} from "lucide-react";',
  '  Loader2,\n  Pin\n} from "lucide-react";'
);

// 2. Add local state & useEffect at component mount
const targetStatesDecl = `  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);`;

const replacementStatesDecl = `  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [pinnedConvIds, setPinnedConvIds] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const loadPinnedAndDrafts = () => {
    if (!currentUser?.id) return;
    try {
      const pinned = localStorage.getItem(\`pinned_chats_\${currentUser.id}\`);
      setPinnedConvIds(pinned ? JSON.parse(pinned) : []);
    } catch {}
    try {
      const savedDrafts = localStorage.getItem(\`drafts_\${currentUser.id}\`);
      setDrafts(savedDrafts ? JSON.parse(savedDrafts) : {});
    } catch {}
  };

  useEffect(() => {
    loadPinnedAndDrafts();

    const handleRelationChange = () => {
      loadPinnedAndDrafts();
    };

    window.addEventListener("ghost:pinned_chats_changed", handleRelationChange);
    window.addEventListener("ghost:drafts_changed", handleRelationChange);

    return () => {
      window.removeEventListener("ghost:pinned_chats_changed", handleRelationChange);
      window.removeEventListener("ghost:drafts_changed", handleRelationChange);
    };
  }, [currentUser?.id]);`;

content = content.replace(targetStatesDecl, replacementStatesDecl);

// 3. Sort conversations list before rendering
const targetSortingAnchor = `            ) : (
              conversations.map((conv) => {`;

const replacementSortingAnchor = `            ) : (
              (() => {
                const sortedConversations = [...conversations].sort((a, b) => {
                  const aPinned = pinnedConvIds.includes(a.id);
                  const bPinned = pinnedConvIds.includes(b.id);
                  if (aPinned && !bPinned) return -1;
                  if (!aPinned && bPinned) return 1;

                  const timeA = a.lastMessage ? new Date(a.lastMessage.created_at).getTime() : new Date(a.createdAt).getTime();
                  const timeB = b.lastMessage ? new Date(b.lastMessage.created_at).getTime() : new Date(b.createdAt).getTime();
                  return timeB - timeA;
                });

                return sortedConversations.map((conv) => {`;

content = content.replace(targetSortingAnchor, replacementSortingAnchor);

// Close the map function correctly
const targetClosingMapping = `                  </button>
                );
              })
            )}`;

const replacementClosingMapping = `                  </button>
                );
              })
              })()
            )}`;

content = content.replace(targetClosingMapping, replacementClosingMapping);

// 4. Update the Conversation Name rendering to append the Pin icon
const targetNameText = `<span className="truncate text-foreground text-xs leading-none">{conv.recipient.name}</span>`;
const replacementNameText = `<span className="truncate text-foreground text-xs leading-none flex items-center gap-1">
                          {conv.recipient.name}
                          {pinnedConvIds.includes(conv.id) && (
                            <Pin className="size-3 text-primary rotate-45 shrink-0" />
                          )}
                        </span>`;

content = content.replace(targetNameText, replacementNameText);

// 5. Update lastMsgText calculations to render Draft indicator if it exists
const targetLastMsgTextCode = `                let lastMsgText = "No messages yet";
                if (lastMsg) {
                  if (lastMsg.type === "text") lastMsgText = lastMsg.content;
                  else if (lastMsg.type === "voice") lastMsgText = "🎤 Voice Note";
                  else if (lastMsg.type === "image") lastMsgText = "🖼 Photo Attachment";
                  else lastMsgText = "📎 Attachment";
                }

                const isOutgoing = lastMsg?.sender_id === currentUser.id;`;

const replacementLastMsgTextCode = `                const draftText = drafts[conv.id];
                let lastMsgText: React.ReactNode = "No messages yet";
                if (draftText && draftText.trim()) {
                  lastMsgText = (
                    <>
                      <span className="text-red-500 font-bold mr-1">Draft:</span>
                      <span className="text-foreground/80 font-medium">{draftText}</span>
                    </>
                  );
                } else if (lastMsg) {
                  if (lastMsg.type === "text") lastMsgText = lastMsg.content;
                  else if (lastMsg.type === "voice") lastMsgText = "🎤 Voice Note";
                  else if (lastMsg.type === "image") lastMsgText = "🖼 Photo Attachment";
                  else lastMsgText = "📎 Attachment";
                }

                const isOutgoing = lastMsg?.sender_id === currentUser.id;`;

content = content.replace(targetLastMsgTextCode, replacementLastMsgTextCode);

// Filter out outgoing prefix if it is a draft
const targetOutgoingPrefix = `<p className="text-[10px] text-muted-foreground truncate leading-normal font-normal max-w-[160px]">
                        {isOutgoing && <span className="text-primary font-semibold mr-1">You:</span>}
                        {lastMsgText}
                      </p>`;

const replacementOutgoingPrefix = `<p className="text-[10px] text-muted-foreground truncate leading-normal font-normal max-w-[160px]">
                        {!draftText && isOutgoing && <span className="text-primary font-semibold mr-1">You:</span>}
                        {lastMsgText}
                      </p>`;

content = content.replace(targetOutgoingPrefix, replacementOutgoingPrefix);

fs.writeFileSync(sidebarPath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-sidebar.tsx updated with Pin and Drafts successfully!");
