const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/media-editor-dialog.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Fix escaped backslashes in template literals
content = content.replace(/\\`/g, '`').replace(/\\\$/g, '$');

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("media-editor-dialog.tsx syntax fixes complete!");
