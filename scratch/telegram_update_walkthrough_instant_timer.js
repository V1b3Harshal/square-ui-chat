const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 77. Inline Instant-Selection Disappearing Timer
- **Instant Timer selection Bar**: Replaced the full-screen timer sub-menu with an inline horizontal pill selector (\`Off\`, \`1x\`, \`5s\`, \`10s\`) placed inside the main preview toolbar.
- **Removed Apply step**: Selecting a timer pill instantly commits the choice to the active \`expirationMode\` state, simplifying the workflow.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with instant timer details!");
