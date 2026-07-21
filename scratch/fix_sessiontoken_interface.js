const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let content = fs.readFileSync(viewPath, 'utf8').replace(/\r\n/g, '\n');

// Inject sessionToken before the closing bracket of ChatConversationViewProps
content = content.replace(
  '  onDeleteChat?: () => void;\n}',
  '  onDeleteChat?: () => void;\n  sessionToken?: string | null;\n}'
);

fs.writeFileSync(viewPath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("ChatConversationViewProps interface successfully updated with sessionToken!");
