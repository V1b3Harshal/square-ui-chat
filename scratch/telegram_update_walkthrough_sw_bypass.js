const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 62. Service Worker Caching Bypass for Localhost
- **Preventing Stale Builds**: Configured the Service Worker in \`public/sw.js\` to immediately bypass caching on \`localhost\` and \`127.0.0.1\`. This resolves issues where compiled Next.js JS chunks and page revisions are cached persistently in the browser, preventing code updates from rendering.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with sw bypass details!");
