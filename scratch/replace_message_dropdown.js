const fs = require('fs');
let content = fs.readFileSync('components/chat/chat-message.tsx', 'utf8');

// Replace rounded-xl with rounded-lg
content = content.replace(/rounded-xl/g, 'rounded-lg');

fs.writeFileSync('components/chat/chat-message.tsx', content, 'utf8');
console.log('Successfully updated chat-message.tsx: rounded-xl replaced with rounded-lg');
