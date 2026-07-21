const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/media-editor-dialog.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const targetStr = 'onOpenChange={(open) =>';
const replacementStr = 'onOpenChange={(open: boolean) =>';

if (content.includes(targetStr)) {
  content = content.replace(targetStr, replacementStr);
  fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("Implicit any type resolved!");
} else {
  console.error("Target string not found!");
}
