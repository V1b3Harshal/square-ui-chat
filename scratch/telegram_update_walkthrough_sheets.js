const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 80. Transitioned Modals to Slide-up Bottom Sheets
- **Slide-up Attachment Drawer**: Converted \`AttachmentDrawer\` to a fixed slide-up sheet from the bottom viewport layer with a dark blur overlay, dragging handle, and clean animations.
- **Slide-up Media Editor Sheet**: Replaced the global Shadcn dialog component for \`MediaEditorDialog\` with a viewport-aligned slide-up bottom sheet, preventing the "new screen" feel and keeping interactions contextual to the active chat viewport.
- **Root Mount Relocation**: Repositioned the mounting declarations in \`chat-conversation-view.tsx\` to the parent document container, avoiding clip issues inside the floating input pill card.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with bottom sheets details!");
