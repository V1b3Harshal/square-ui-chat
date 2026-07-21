const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 26. Dynamic Co-Existing Reactions & Type Safety Updates
- **Co-Existing Reactions**: Fixed the optimistic update check inside \`components/chat/chat-main.tsx\` that previously conflated user/partner reactions on incoming messages.Tapping a reaction now consistently sets your own reaction (\`reaction: emoji\`) while leaving the partner's reaction (\`aiReaction\`) untouched, letting both reactions display simultaneously in the pill capsule.
- **Dynamic Reply Logs Names**: Handled database loading details inside \`mapDbMessage\` in \`components/chat/chat-main.tsx\` to pull replied-to names from history rows with null-safety checks (\`recipient?.name || "Partner"\`).
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with reactions mapping details!");
