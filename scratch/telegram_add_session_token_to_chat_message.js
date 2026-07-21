const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const targetStr = `                        isMultiSelectMode={isMultiSelectMode}
                        isSelected={selectedMessageIds?.has(msg.id)}
                        onToggleSelect={onToggleSelect}
                      />`;

const replacementStr = `                        isMultiSelectMode={isMultiSelectMode}
                        isSelected={selectedMessageIds?.has(msg.id)}
                        onToggleSelect={onToggleSelect}
                        sessionToken={sessionToken}
                      />`;

if (content.includes(targetStr)) {
  content = content.replace(targetStr, replacementStr);
  fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("sessionToken passed to ChatMessage successfully!");
} else {
  console.error("Target ChatMessage instantiation not found in chat-conversation-view.tsx!");
}
