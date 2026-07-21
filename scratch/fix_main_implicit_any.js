const fs = require('fs');
const path = require('path');

const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let content = fs.readFileSync(mainPath, 'utf8').replace(/\r\n/g, '\n');

const targetLine = '              onForwardInitiated={(m) => handleStartForward([m])}';
const replacementLine = '              onForwardInitiated={(m: any) => handleStartForward([m])}';

if (content.includes(targetLine)) {
  content = content.replace(targetLine, replacementLine);
  fs.writeFileSync(mainPath, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("Implicit any on forward callback parameter fixed successfully inside chat-main.tsx!");
} else {
  console.error("Target line in chat-main.tsx not found!");
}
