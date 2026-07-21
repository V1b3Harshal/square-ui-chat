const fs = require('fs');
const content = fs.readFileSync('components/chat/chat-main.tsx', 'utf8');
const lines = content.split('\n');

for (let i = 1400; i <= 1424; i++) {
  console.log(`${i}: ${JSON.stringify(lines[i-1])}`);
}
