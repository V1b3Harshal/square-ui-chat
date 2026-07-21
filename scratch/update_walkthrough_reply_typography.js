const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 31. Unified Reply Typography Scale
- **Typography Alignment**: Raised text sizes inside the nested reply banner in \`components/chat/chat-message.tsx\` to keep bubble text styles clean and cohesive:
  - **Author Name**: Set to \`text-[13px] font-bold\`.
  - **Replied Message Content**: Set to \`text-[14px]\` (very close to the primary \`15px\` message font size).
- **Reduced Visual Variance**: Prevents excessive font size changes across bubble components, creating a more uniform and readable layout.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with typography scale details!");
