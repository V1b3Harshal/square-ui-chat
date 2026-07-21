const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let content = fs.readFileSync(viewPath, 'utf8');

// Replace recipient={recipient} with recipient={recipient as any} inside the mobile contact drawer
content = content.replace(
  'recipient={recipient}',
  'recipient={recipient as any}'
);

fs.writeFileSync(viewPath, content, 'utf8');
console.log("Recipient type cast applied!");
