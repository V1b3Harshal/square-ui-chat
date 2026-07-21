const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Update timePosition margins from 7px to 10px to align perfectly with px-2.5 padding (10px)
const targetTimePosition = '            const timePosition = isUser ? "right-[7px]" : "left-[7px]";';
const replacementTimePosition = '            const timePosition = isUser ? "right-[10px]" : "left-[10px]";';

if (content.includes(targetTimePosition)) {
  content = content.replace(targetTimePosition, replacementTimePosition);
  console.log("Timestamp margins aligned to 10px!");
} else {
  console.error("Target time position statement not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx time margin optimization complete!");
