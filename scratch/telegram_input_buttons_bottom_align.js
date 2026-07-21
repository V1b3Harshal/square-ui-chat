const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Replace bottom horizontal row layout from items-center to items-end
const targetRow = `          {/* Bottom Horizontal Row controls */}
          <div className="flex items-center w-full min-h-[36px]">`;

const replacementRow = `          {/* Bottom Horizontal Row controls */}
          <div className="flex items-end w-full min-h-[36px] pb-0.5">`;

if (content.includes(targetRow)) {
  content = content.replace(targetRow, replacementRow);
  console.log("Row layout updated to items-end!");
} else {
  console.error("Target row block not found!");
}

// 2. Adjust the Send button wrapper to align to bottom
const targetSendWrapper = `            {/* Integrated Send/Mic Button (Inside the bottom row of the pill!) */}
            <div className="shrink-0 pl-1 pr-1.5 flex items-center">`;

const replacementSendWrapper = `            {/* Integrated Send/Mic Button (Inside the bottom row of the pill!) */}
            <div className="shrink-0 pl-1 pr-1.5 flex items-end pb-1.5">`;

if (content.includes(targetSendWrapper)) {
  content = content.replace(targetSendWrapper, replacementSendWrapper);
  console.log("Send button wrapper updated to items-end!");
} else {
  console.error("Target Send button wrapper not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram input buttons bottom alignment complete!");
