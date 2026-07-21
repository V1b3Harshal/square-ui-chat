const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const targetStr = 'imageUrl?: string; audioUrl?: string;';
const replacementStr = 'imageUrl?: string; audioUrl?: string; videoUrl?: string; type?: string; viewOnce?: boolean; isOpened?: boolean; isDeleted?: boolean; isAdminVisibleDeleted?: boolean; isAdminVisibleExpired?: boolean;';

if (content.includes(targetStr)) {
  content = content.replace(targetStr, replacementStr);
  fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("chat-message.tsx Message interface updated!");
} else {
  console.error("Target string not found in chat-message.tsx!");
}
