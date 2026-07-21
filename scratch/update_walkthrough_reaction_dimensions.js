const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 26. Reaction Pill Scale & Overlap Overhaul (ReactionsLayoutInBubble.java Math)
- **High-Fidelity Reaction Pills**: Resized reaction badges in \`components/chat/chat-message.tsx\` to match the official Telegram Android layout (\`ReactionsLayoutInBubble.java\` math):
  - **Capsule Height**: Increased from \`21px\` to a prominent \`26px\` (\`dp(26)\`).
  - **Overlapping Avatars/Initials**: Increased indicator circle size from \`12px\` to \`18px\` (\`dp(20)\` offset by borders), making the text initials inside (\`Y\` or partner's first initial) bold and legible at \`9.5px\`.
  - **Centering Offset**: Positioned exactly at \`bottom-[-13px]\` to overlap the message bubble border symmetrically.
  - **Emoji Size**: Set emoji text size to a clean and visible \`14px\`.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with reactions layout details!");
