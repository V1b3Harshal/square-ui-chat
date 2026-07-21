const fs = require('fs');
const path = require('path');

const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let content = fs.readFileSync(mainPath, 'utf8').replace(/\r\n/g, '\n');

// 1. Update the delete handler definitions block
const targetHandlers = `  const handleDeleteChat = async () => {
    if (!conversationId) return;
    if (!confirm("Are you sure you want to clear this entire chat history? This cannot be undone.")) return;
    
    // Clear all messages in the active conversation
    for (const msg of messages) {
      try {
        const headers: Record<string, string> = {
          Authorization: \`Bearer \${sessionToken}\`,
        };
        if (shadowUserId) {
          headers["X-Shadow-As"] = shadowUserId;
        }
        await fetch(\`/api/chat/messages?messageId=\${msg.id}\`, {
          method: "DELETE",
          headers
        });
      } catch (err) {
        console.error("Failed to delete message:", err);
      }
    }
    setMessages([]);
    if (onCloseChat) onCloseChat();
  };`;

const replacementHandlers = `  const handleClearChat = async () => {
    if (!conversationId) return;
    try {
      const headers: Record<string, string> = {
        Authorization: \`Bearer \${sessionToken}\`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }
      const res = await fetch(\`/api/chat/conversations?conversationId=\${conversationId}&clearOnly=true\`, {
        method: "DELETE",
        headers
      });
      if (res.ok) {
        setMessages([]);
      }
    } catch (err) {
      console.error("Failed to clear chat history:", err);
    }
  };

  const handleDeleteChat = async (deleteForBoth: boolean) => {
    if (!conversationId) return;
    try {
      const headers: Record<string, string> = {
        Authorization: \`Bearer \${sessionToken}\`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }
      const res = await fetch(\`/api/chat/conversations?conversationId=\${conversationId}&deleteForBoth=\${deleteForBoth}\`, {
        method: "DELETE",
        headers
      });
      if (res.ok) {
        setMessages([]);
        if (onCloseChat) onCloseChat();
      }
    } catch (err) {
      console.error("Failed to delete chat:", err);
    }
  };`;

if (content.includes(targetHandlers)) {
  content = content.replace(targetHandlers, replacementHandlers);
  console.log("Delete/Clear handlers defined in chat-main.tsx.");
} else {
  console.error("Target delete handler block in chat-main.tsx not found!");
}

// 2. Update ChatConversationView prop rendering
const targetPropCall = `              onDeleteMessage={handleDeleteMessage} // Unsend support
              onDeleteChat={handleDeleteChat}
              onViewProfile={onViewProfile}`;

const replacementPropCall = `              onDeleteMessage={handleDeleteMessage} // Unsend support
              onDeleteChat={handleDeleteChat}
              onClearChat={handleClearChat}
              sessionToken={sessionToken}
              onViewProfile={onViewProfile}`;

if (content.includes(targetPropCall)) {
  content = content.replace(targetPropCall, replacementPropCall);
  console.log("Props passed to ChatConversationView updated successfully.");
} else {
  console.error("Target props inside ChatConversationView call not found!");
}

fs.writeFileSync(mainPath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-main.tsx updated successfully!");
