const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 47. Clean Native Textarea & Minimal Icon Hover Styles
- **Native Textarea Overrides**: Swapped the shadcn \`<Textarea />\` component for a native HTML \`<textarea />\` tag inside \`components/chat/chat-conversation-view.tsx\`. This completely strips default border styles, shadows, and rounded container boxes from the input box itself.
- **Transparent Icon Hover Effects**:
  - **No Background Highlights**: Removed all gray circular hover backgrounds (\`hover:bg-muted\`, \`bg-primary/10\`, \`bg-white/5\`) from the Smile, Paperclip, Mic, Close, and Trash buttons.
  - **Clean Color Transition**: Configured the buttons to remain transparent, transitioning only the icon stroke color on hover (turning to Telegram blue \`#2481cc\` / \`#5288c1\` or destructive red \`text-destructive\`), matching clean professional designs.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with button cleanup details!");
