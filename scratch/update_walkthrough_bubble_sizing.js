const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 27. Dynamic Bubble Min-Width Scaling (Collision Prevention)
- **Responsive Width Boundaries**: Implemented dynamic min-width constraints in \`components/chat/chat-message.tsx\` to prevent collisions between absolute-positioned bottom-left reactions and bottom-right timestamps:
  - **No Reactions**: Enforces a safe \`min-w-[76px]\` baseline.
  - **Single Reaction**: Dynamically scales the minimum bubble width to \`min-w-[135px]\` to accommodate the capsule pill and time.
  - **Double Reactions**: Dynamically scales to \`min-w-[170px]\` to give ample space for both initials indicator circles, emojis, and the timestamp.
- **Visual Integrity**: If text is extremely short (e.g. "K" or "Nhi"), the bubble expands just enough to keep all elements separated and readable in real time, mirroring Telegram's measurement cell calculations.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with bubble sizing details!");
