const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 92. tldraw Color Scheme Preference Fix
- **Fixed Validator Crash**: Corrected the preference key inside \`editor.user.updateUserPreferences()\` from the unsupported \`isDarkMode: true\` to the official \`colorScheme: "dark"\`, resolving the runtime validator exception.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with tldraw dark preferences details!");
