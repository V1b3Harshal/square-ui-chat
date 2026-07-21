const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 39. Replied-To Message Truncation & Formatting
- **Inline Text Normalization**: Configured text rendering inside the reply preview banner in \`components/chat/chat-message.tsx\` to prevent formatting breaks:
  - **Newline Cleanups**: Replaces all newlines (\`\\n\`) with spaces to prevent multi-line vertical spans.
  - **Length Caps**: Truncates text longer than 42 characters down to 39 characters followed by \`...\` at the JS level.
  - **CSS Clamp Fallback**: Applies both \`truncate\` and \`line-clamp-1\` classes to keep the text container layout bound.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with truncation details!");
