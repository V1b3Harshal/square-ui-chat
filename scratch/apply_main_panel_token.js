const fs = require('fs');
const path = require('path');

const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let content = fs.readFileSync(mainPath, 'utf8').replace(/\r\n/g, '\n');

const targetPanel = `            <ChatRightPanel 
              currentUser={currentUser}
              recipient={recipient}
              messages={messages}
            />`;

const replacementPanel = `            <ChatRightPanel 
              currentUser={currentUser}
              recipient={recipient}
              messages={messages}
              sessionToken={sessionToken}
            />`;

if (content.includes(targetPanel)) {
  content = content.replace(targetPanel, replacementPanel);
  fs.writeFileSync(mainPath, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("ChatRightPanel inside chat-main.tsx updated with sessionToken successfully!");
} else {
  console.error("Target ChatRightPanel rendering in chat-main.tsx not found!");
}
