const fs = require('fs');
const path = require('path');

const sidebarPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-sidebar.tsx';
let content = fs.readFileSync(sidebarPath, 'utf8').replace(/\r\n/g, '\n');

const targetListener = `      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages" },
        () => {
          fetchConversations();
        }
      )
      .subscribe();`;

const replacementListener = `      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages" },
        () => {
          fetchConversations();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversation_participants" },
        () => {
          fetchConversations();
        }
      )
      .subscribe();`;

if (content.includes(targetListener)) {
  content = content.replace(targetListener, replacementListener);
  fs.writeFileSync(sidebarPath, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("Realtime listener for conversation_participants added to chat-sidebar.tsx successfully!");
} else {
  console.error("Target realtime messages listener in chat-sidebar.tsx not found!");
}
