const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const targetDestruct = `  isReplyingTarget = false,
  isFlashed = false,
  onToggleSelect
}: ChatMessageProps) {`;

const replacementDestruct = `  isReplyingTarget = false,
  isFlashed = false,
  onToggleSelect,
  sessionToken
}: ChatMessageProps) {`;

if (content.includes(targetDestruct)) {
  content = content.replace(targetDestruct, replacementDestruct);
  fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("ChatMessage destructuring parameters updated!");
} else {
  console.error("Target destructuring block not found!");
}
