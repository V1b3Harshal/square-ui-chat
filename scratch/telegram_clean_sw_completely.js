const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/public/sw.js';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Replace all occurrences of typescript annotations
content = content.replace(/\(event: any\)/g, 'event');
content = content.replace(/\(clientList: any\[\]\)/g, 'clientList');

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Service Worker cleaned completely of TypeScript annotations!");
