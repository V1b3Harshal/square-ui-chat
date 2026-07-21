const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 22. Contour-Aligned Scroll Highlight (No Wide Outlines)
- **Bubble Selection Highlight**: Changed target selectors inside \`handleScrollToMessage\` in \`components/chat/chat-conversation-view.tsx\` to locate the actual \`.message-bubble\` inside the row element.
- **Tight Capsule Contours**: Instead of showing a wide rectangular border outline across the entire page, it applies a tight, perfectly shaped highlight ring (\`ring-[2.5px] ring-[#2481cc]/60\`) directly matching the rounded capsule corners of the bubble itself, which automatically fades after 1.2s.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with scroll highlight details!");
