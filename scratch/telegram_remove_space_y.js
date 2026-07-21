const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Replace the space-y-3 container class
const targetLine = `<div className="max-w-[640px] w-full mx-auto px-3 md:px-6 py-4 space-y-3">`;
const replacementLine = `<div className="max-w-[640px] w-full mx-auto px-3 md:px-6 py-4">`;

if (content.includes(targetLine)) {
  content = content.replace(targetLine, replacementLine);
  console.log("space-y-3 removed from chat-conversation-view.tsx container!");
} else {
  console.error("Target container line not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram container space-y fix complete!");
