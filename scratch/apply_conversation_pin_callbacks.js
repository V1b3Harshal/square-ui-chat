const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let content = fs.readFileSync(viewPath, 'utf8').replace(/\r\n/g, '\n');

// 1. Add supabase import
content = content.replace(
  'import { ChatRightPanel } from "@/components/chat/chat-right-panel";',
  'import { ChatRightPanel } from "@/components/chat/chat-right-panel";\nimport { supabase } from "@/lib/supabase";'
);

// 2. Inject pinned message state, load effect, and handlers
const targetDraftsLoad = `  // Load draft text on room load
  useEffect(() => {
    if (!conversationId || !currentUser?.id) return;
    try {
      const draftsKey = \`drafts_\${currentUser.id}\`;
      const draftsStr = localStorage.getItem(draftsKey);
      const draftsObj = draftsStr ? JSON.parse(draftsStr) : {};
      const activeDraft = draftsObj[conversationId] || "";
      onMessageChange(activeDraft);
    } catch {}
    // Reset search box when switching chats
    setShowSearch(false);
    setMessageSearchQuery("");
  }, [conversationId, currentUser?.id]);`;

const replacementDraftsLoad = `  // Load draft text on room load
  useEffect(() => {
    if (!conversationId || !currentUser?.id) return;
    try {
      const draftsKey = \`drafts_\${currentUser.id}\`;
      const draftsStr = localStorage.getItem(draftsKey);
      const draftsObj = draftsStr ? JSON.parse(draftsStr) : {};
      const activeDraft = draftsObj[conversationId] || "";
      onMessageChange(activeDraft);
    } catch {}
    // Reset search box when switching chats
    setShowSearch(false);
    setMessageSearchQuery("");
  }, [conversationId, currentUser?.id]);

  const [pinnedMessageId, setPinnedMessageId] = useState<string | null>(null);

  const loadPinnedMessage = async () => {
    if (!conversationId || !sessionToken) return;
    try {
      const res = await fetch(\`/api/chat/conversations?conversationId=\${conversationId}\`, {
        headers: { Authorization: \`Bearer \${sessionToken}\` }
      });
      if (res.ok) {
        const data = await res.json();
        setPinnedMessageId(data.pinnedMessageId || null);
      }
    } catch (e) {
      console.error("Failed to load pinned message ID:", e);
    }
  };

  useEffect(() => {
    loadPinnedMessage();

    if (!conversationId) return;

    // Realtime listener for pinned message changes on the conversation row
    const channel = supabase
      .channel(\`chat-conversation-pinned-\${conversationId}-\${Math.random().toString(36).substring(2, 9)}\`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "conversations",
          filter: \`id=eq.\${conversationId}\`
        },
        (payload: any) => {
          setPinnedMessageId(payload.new.pinned_message_id || null);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, sessionToken]);

  const handlePinMessage = async (msg: any) => {
    if (!conversationId || !sessionToken) return;
    try {
      const res = await fetch("/api/chat/conversations/pin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: \`Bearer \${sessionToken}\`
        },
        body: JSON.stringify({ conversationId, messageId: msg.id })
      });
      if (res.ok) {
        setPinnedMessageId(msg.id);
      }
    } catch (e) {
      console.error("Failed to pin message:", e);
    }
  };

  const handleUnpinMessage = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent scroll trigger
    if (!conversationId || !sessionToken) return;
    try {
      const res = await fetch(\`/api/chat/conversations/pin?conversationId=\${conversationId}\`, {
        method: "DELETE",
        headers: { Authorization: \`Bearer \${sessionToken}\` }
      });
      if (res.ok) {
        setPinnedMessageId(null);
      }
    } catch (e) {
      console.error("Failed to unpin message:", e);
    }
  };`;

content = content.replace(targetDraftsLoad, replacementDraftsLoad);

// 3. Bind onPinMessage={handlePinMessage} to ChatMessage
content = content.replace(
  `                  <ChatMessage
                    message={msg}
                    isCovered={privacyMode && index < messages.length - 1}
                    onReply={handleReply}
                    onScrollToMessage={handleScrollToMessage}
                    onReaction={onReaction}
                    onExpire={onExpire}
                    onStickerClick={handleStickerClick}
                  />`,
  `                  <ChatMessage
                    message={msg}
                    isCovered={privacyMode && index < messages.length - 1}
                    onReply={handleReply}
                    onScrollToMessage={handleScrollToMessage}
                    onReaction={onReaction}
                    onExpire={onExpire}
                    onPinMessage={handlePinMessage}
                    onStickerClick={handleStickerClick}
                  />`
);

fs.writeFileSync(viewPath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Successfully bound Pin message callbacks in chat-conversation-view.tsx!");
