const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let viewContent = fs.readFileSync(viewPath, 'utf8');

// Normalize line endings to LF for replacement safety
let normalized = viewContent.replace(/\r\n/g, '\n');

// 1. Add onDeleteChat prop to the interface definition
normalized = normalized.replace(
  '  onCancelMultiSelect?: () => void;\n}',
  '  onCancelMultiSelect?: () => void;\n  onDeleteChat?: () => void;\n}'
);

// 2. Destructure onDeleteChat in the function parameters
normalized = normalized.replace(
  '  onCancelMultiSelect,\n}: ChatConversationViewProps)',
  '  onCancelMultiSelect,\n  onDeleteChat,\n}: ChatConversationViewProps)'
);

// Write back with CRLF line endings
fs.writeFileSync(viewPath, normalized.replace(/\n/g, '\r\n'), 'utf8');
console.log("onDeleteChat prop declarations injected successfully!");
