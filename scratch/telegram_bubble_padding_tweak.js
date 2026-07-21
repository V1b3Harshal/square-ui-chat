const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Update vertical padding dynamically based on reaction presence
const targetPadding = `                  bubbleBgClass,
                  bubbleTextClass,
                  "pt-1.5 pb-[19px] px-3",`;

const replacementPadding = `                  bubbleBgClass,
                  bubbleTextClass,
                  "pt-1.5 px-3",
                  (message.reaction || message.aiReaction) ? "pb-[25px]" : "pb-[19px]",`;

if (content.includes(targetPadding)) {
  content = content.replace(targetPadding, replacementPadding);
  console.log("Dynamic padding class applied!");
} else {
  console.error("Target padding class block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx vertical expansion optimization complete!");
