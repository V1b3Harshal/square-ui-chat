const fs = require('fs');

const files = [
  'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx',
  'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-main.tsx',
  'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx',
  'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-right-panel.tsx',
  'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/mock-data/chats.ts'
];

files.forEach(path => {
  if (!fs.existsSync(path)) return;
  let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

  // Find interface Message { ... }
  // We can search for block matching imageUrl?: string;
  const targetStr = `imageUrl?: string;
  audioUrl?: string;`;

  const replacementStr = `imageUrl?: string;
  audioUrl?: string;
  videoUrl?: string;
  type?: string;
  viewOnce?: boolean;
  isOpened?: boolean;
  isDeleted?: boolean;
  isAdminVisibleDeleted?: boolean;
  isAdminVisibleExpired?: boolean;`;

  if (content.includes(targetStr)) {
    content = content.replace(targetStr, replacementStr);
    fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
    console.log(`Updated Message interface in ${path}`);
  } else {
    // Attempt second common variant
    const targetStr2 = `  imageUrl?: string;\n  audioUrl?: string;`;
    if (content.includes(targetStr2)) {
      content = content.replace(targetStr2, `  imageUrl?: string;\n  audioUrl?: string;\n  videoUrl?: string;\n  type?: string;\n  viewOnce?: boolean;\n  isOpened?: boolean;\n  isDeleted?: boolean;\n  isAdminVisibleDeleted?: boolean;\n  isAdminVisibleExpired?: boolean;`);
      fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
      console.log(`Updated Message interface (variant 2) in ${path}`);
    } else {
      console.error(`Could not locate target in ${path}`);
    }
  }
});
