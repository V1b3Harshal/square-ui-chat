const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let content = fs.readFileSync(viewPath, 'utf8');

// Normalize line endings to LF
content = content.replace(/\r\n/g, '\n');

// 1. Add ChatRightPanel import if not present
if (!content.includes('import { ChatRightPanel }')) {
  content = content.replace(
    'import { cn } from "@/lib/utils";',
    'import { cn } from "@/lib/utils";\nimport { ChatRightPanel } from "@/components/chat/chat-right-panel";'
  );
  console.log("Injected ChatRightPanel import.");
}

// 2. Fix the implicit 'any' types for filtering IDs
content = content.replace(
  'updatedList = mutedList.filter(id => id !== recipient.id);',
  'updatedList = mutedList.filter((id: string) => id !== recipient.id);'
);

content = content.replace(
  'updatedList = blockedList.filter(id => id !== recipient.id);',
  'updatedList = blockedList.filter((id: string) => id !== recipient.id);'
);

// Save back with CRLF line endings
fs.writeFileSync(viewPath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Imports and filter types fixed successfully!");
