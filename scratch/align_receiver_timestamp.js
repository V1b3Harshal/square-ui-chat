const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Change timePosition calculation to always use right-[7px]
const targetTimePosition = '            const timePosition = isUser ? "right-[7px]" : "left-[7px]";';
const replacementTimePosition = '            const timePosition = "right-[7px]";';

if (content.includes(targetTimePosition)) {
  content = content.replace(targetTimePosition, replacementTimePosition);
  console.log("Timestamp positioning updated to right-aligned for both!");
} else {
  console.error("Target timestamp positioning not found!");
}

// 2. Adjust inline spacer widths to correspond with right-aligned timestamp
const targetSpacer = `                        width: isUser 
                          ? (message.isEdited ? "70px" : "44px") 
                          : (message.isEdited ? "56px" : "30px"),`;

const replacementSpacer = `                        width: isUser 
                          ? (message.isEdited ? "68px" : "44px") 
                          : (message.isEdited ? "56px" : "32px"),`;

if (content.includes(targetSpacer)) {
  content = content.replace(targetSpacer, replacementSpacer);
  console.log("Inline spacer widths optimized!");
} else {
  console.error("Target spacer block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx receiver alignment complete!");
