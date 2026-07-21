const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 37. Vertically Inverted Group Tail Corners
- **Vertical Inversion of Tails**: Swapped top and bottom tail pointed corners inside \`components/chat/chat-message.tsx\`:
  - **Group-First Messages**: Received bottom-corner tails (\`rounded-br-none\` for senders, \`rounded-bl-none\` for receivers).
  - **Group-Last/Isolated Messages**: Received top-corner tails (\`rounded-tr-none\` for senders, \`rounded-tl-none\` for receivers).
- **Inverted Stack Outline**: Swapping these structures inverts the group visual flow, letting the top messages have bottom tails and the bottom/isolated messages have top tails.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with inverted tails details!");
