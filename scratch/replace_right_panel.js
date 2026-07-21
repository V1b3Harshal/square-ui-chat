const fs = require('fs');
let content = fs.readFileSync('components/chat/chat-right-panel.tsx', 'utf8');

// Replace all rounded-xl with rounded-lg
content = content.replace(/rounded-xl/g, 'rounded-lg');

fs.writeFileSync('components/chat/chat-right-panel.tsx', content, 'utf8');
console.log('Successfully updated chat-right-panel.tsx: rounded-xl replaced with rounded-lg');
