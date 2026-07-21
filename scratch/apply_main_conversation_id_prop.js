const fs = require('fs');
const path = require('path');

const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let content = fs.readFileSync(mainPath, 'utf8').replace(/\r\n/g, '\n');

const targetProps = `              onDeleteChat={handleDeleteChat}
              onClearChat={handleClearChat}
              sessionToken={sessionToken}
              onViewProfile={onViewProfile}`;

const replacementProps = `              onDeleteChat={handleDeleteChat}
              onClearChat={handleClearChat}
              sessionToken={sessionToken}
              conversationId={conversationId}
              onViewProfile={onViewProfile}`;

if (content.includes(targetProps)) {
  content = content.replace(targetProps, replacementProps);
  fs.writeFileSync(mainPath, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("conversationId prop added to ChatConversationView inside chat-main.tsx successfully!");
} else {
  console.error("Target props block inside chat-main.tsx not found!");
}
