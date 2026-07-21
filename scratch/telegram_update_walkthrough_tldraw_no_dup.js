const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 101. Prevent Image Duplication in Draw Mode
- **Removed internal tldraw image shape**: Stopped inserting the background image shape inside the \`Tldraw\` canvas. Since the base photo is already rendered as an underlying \`<img>\` and visible through the transparent tldraw board, this removes duplicate overlays and alignment offsets.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with duplication fix details!");
