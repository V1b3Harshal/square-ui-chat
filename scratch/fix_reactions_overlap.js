const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Replace badgePosition assignment to always be left-[-6px]
const targetBadgePosition = '            const badgePosition = isUser ? "left-[-6px]" : "right-[-6px]";';
const replacementBadgePosition = '            const badgePosition = "left-[-6px]";';

if (content.includes(targetBadgePosition)) {
  content = content.replace(targetBadgePosition, replacementBadgePosition);
  fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("Reaction badge position set to left-[-6px] for both bubbles!");
} else {
  console.error("Target badge position block not found!");
}
