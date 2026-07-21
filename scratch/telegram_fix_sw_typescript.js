const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/public/sw.js';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Replace (event as any) with event, and (self as any) with self
content = content.replace(/\(event as any\)/g, 'event');
content = content.replace(/\(self as any\)/g, 'self');

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Service Worker typescript casts removed successfully!");
