const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 30. Fully Nested Replies Inside Bubble Container
- **Unified Nesting**: Moved the replied-to preview button panel inside the primary message bubble container in \`components/chat/chat-message.tsx\`.
- **Integrated Background wrapping**: The message bubble's background color (green for user, white/dark-zinc for partner) now extends perfectly to wrap the reply banner panel.
- **Event Propagation Restrained**: Handled propagation explicitly with \`e.stopPropagation()\` inside the reply buttons click handler to prevent opening the reactions menu when clicking to scroll/focus the target replied-to message.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with nested replies details!");
