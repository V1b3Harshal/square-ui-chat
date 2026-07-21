const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c5-084749528054\\walkthrough.md';
let content = '';
try {
  content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
} catch {
  // Try mapping path or create
  const fallbackPath = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
  content = fs.readFileSync(fallbackPath, 'utf8').replace(/\r\n/g, '\n');
}

const addition = `
### 52. Position-Corrected Full-width Attachment Drawer
- **Capsule Scope Relocation**: Moved the \`AttachmentDrawer\` tag out of the paperclip button container and anchored it directly inside the main parent \`relative\` input capsule card.
- **Full Horizontal Width**: The drawer now spans the full width of the input capsule (max 640px) matching native Telegram drawers instead of being squished within the narrow width of the paperclip button.
`;

content = content + addition;
fs.writeFileSync(path.includes('89c5') ? path.replace('89c5', '89c0') : path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with mounting structure fixes!");
