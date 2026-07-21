const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 95. tldraw Brush Style Update Method
- **Updated style configuration API**: Changed the brush configuration calls to use the official \`editor.setStyleForNextShapes(DefaultColorStyle, color)\` and \`editor.setStyleForNextShapes(DefaultSizeStyle, size)\` APIs, resolving the runtime \`editor.updateSharedStyles\` exception.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with tldraw brush details!");
