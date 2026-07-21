const fs = require('fs');
const path = require('path');

// 1. Fix chat-conversation-view.tsx
const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let viewContent = fs.readFileSync(viewPath, 'utf8').replace(/\r\n/g, '\n');

// Inject onViewProfile into interface ChatConversationViewProps
viewContent = viewContent.replace(
  '  onDeleteChat?: () => void;\n}',
  '  onDeleteChat?: () => void;\n  onViewProfile?: (user: any) => void;\n}'
);

// Inject onViewProfile into destructured parameters list
viewContent = viewContent.replace(
  '  currentUser,\n  onDeleteChat\n}: ChatConversationViewProps)',
  '  currentUser,\n  onDeleteChat,\n  onViewProfile\n}: ChatConversationViewProps)'
);

fs.writeFileSync(viewPath, viewContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-conversation-view.tsx fixed successfully!");

// 2. Fix chat-right-panel.tsx
const rightPanelPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-right-panel.tsx';
let rightPanelContent = fs.readFileSync(rightPanelPath, 'utf8').replace(/\r\n/g, '\n');

rightPanelContent = rightPanelContent.replace(
  '  LogOut\n} from "lucide-react";',
  '  LogOut,\n  MessageSquare\n} from "lucide-react";'
);

fs.writeFileSync(rightPanelPath, rightPanelContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-right-panel.tsx fixed successfully!");
