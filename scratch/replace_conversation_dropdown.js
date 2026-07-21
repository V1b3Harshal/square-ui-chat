const fs = require('fs');
let content = fs.readFileSync('components/chat/chat-conversation-view.tsx', 'utf8');

// Replace rounded-xl with rounded-lg
content = content.replace(/rounded-xl/g, 'rounded-lg');

fs.writeFileSync('components/chat/chat-conversation-view.tsx', content, 'utf8');
console.log('Successfully updated chat-conversation-view.tsx: rounded-xl replaced with rounded-lg');
