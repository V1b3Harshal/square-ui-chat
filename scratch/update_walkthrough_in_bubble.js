const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 29. Fully Enclosed In-Bubble Reaction Layouts
- **Embedded Sizing & Alignment**: Shifted reaction pills inside the message bubble container in \`components/chat/chat-message.tsx\` instead of overlapping the bottom edge.
  - **Reaction Position**: Placed absolutely at \`bottom-[6px] left-[12px]\`.
  - **Timestamp Position**: Placed absolutely at \`bottom-[7px] right-[12px]\` when reactions are active, and \`bottom-[2.5px] right-[10px]\` when empty.
  - **Dynamic Background Wrap**: When reactions exist, padding bottom expands to \`pb-[38px]\`, ensuring the bubble background extends perfectly under both the reaction pill and timestamp.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with reaction inside bubble details!");
