const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 81. Inset-based Full Width and Full Height Sheets
- **Exact Chat panel Bounds**: Positioned the overlays as \`absolute\` inside the chat panel column with parent \`relative overflow-hidden\` constraints. This ensures both panels occupy the precise width limits of the active conversation area (matching left side borders on split screens).
- **Subtle Transparent Overlay**: Replaced the backdrop blurs with a simple transparent background (\`bg-black/25\` and \`bg-black/60\`) to remain lightweight.
- **Maximum Editor Area**: Configured the photo editor to use \`absolute inset-0\`. The editor fills 100% of the width and height of the active chat window, eliminating the white outline border issue completely.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with full-width details!");
