const fs = require('fs');
const path = require('path');

const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let mainContent = fs.readFileSync(mainPath, 'utf8');

// Declare handleDeleteChat right next to handleBulkDelete
const deleteChatFunc = `  const handleDeleteChat = async () => {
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

mainContent = mainContent.replace(
  `  const handleBulkDelete = async () => {`,
  `${deleteChatFunc}\n\n  const handleBulkDelete = async () => {`
);

// Pass onDeleteChat to ChatConversationView rendering inside chat-main.tsx
mainContent = mainContent.replace(
  `              onDeleteMessage={handleDeleteMessage} // Unsend support`,
  `              onDeleteMessage={handleDeleteMessage} // Unsend support\n              onDeleteChat={handleDeleteChat}`
);

fs.writeFileSync(mainPath, mainContent, 'utf8');
console.log("chat-main.tsx updated successfully!");
