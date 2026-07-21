const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Add onDoubleClick gesture to bubble container
const targetOnClick = `      onClick={() => {
        if (isMultiSelectMode) {
          onToggleSelect?.(message.id);
        }
      }}`;

const replacementOnClick = `      onClick={() => {
        if (isMultiSelectMode) {
          onToggleSelect?.(message.id);
        }
      }}
      onDoubleClick={(e) => {
        if (!isMultiSelectMode && onReply) {
          e.preventDefault();
          onReply(message);
        }
      }}`;

if (content.includes(targetOnClick)) {
  content = content.replace(targetOnClick, replacementOnClick);
  console.log("Double-click reply gesture added!");
} else {
  console.error("Target onClick block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx double-click logic complete!");
