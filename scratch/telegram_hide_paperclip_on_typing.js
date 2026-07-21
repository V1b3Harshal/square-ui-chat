const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const targetBtn = `              {/* Attachment Button (Paperclip) */}
            {!isRecording && (
              <div className="shrink-0 relative flex items-center pr-0.5">`;

const replacementBtn = `              {/* Attachment Button (Paperclip) */}
            {!isRecording && !message.trim() && (
              <div className="shrink-0 relative flex items-center pr-0.5">`;

if (content.includes(targetBtn)) {
  content = content.replace(targetBtn, replacementBtn);
  console.log("Paperclip attachment button is now hidden when typing text!");
} else {
  console.error("Target paperclip container block not found in chat-conversation-view.tsx!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Typing-aware layout update complete!");
