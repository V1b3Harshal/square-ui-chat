const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 36. Snug Tail-Side Outer Corners ([5px] Radius)
- **Sharp Outer Margins**: Updated edge layout properties in \`components/chat/chat-message.tsx\` to sharpen the curvature of all outer tail-side corners (both top and bottom):
  - **Flat Outer Profile**: The non-tail corners on the screen-border alignment side are set to a tighter \`5px\` radius (\`rounded-tr-[5px]\` / \`rounded-br-[5px]\` for senders, \`rounded-tl-[5px]\` / \`rounded-bl-[5px]\` for receivers).
  - **Tails Intact**: Tail structures (bottom-pointed or top-pointed) remain at 0px rounding, preserving the pointed tail logic.
  - **Inner Edges Curved**: Symmetrical \`rounded-2xl\` (16px) curves are maintained on all inner-facing corners to draw soft, curvy layouts towards the center screen.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with tail snug corners details!");
