const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 96. Bounded tldraw Canvas and Locked Camera Option
- **Restricted drawing viewport**: Constrained the drawing canvas to match the photo's calculated dimensions (\`fitDims.width\` by \`fitDims.height\`). Since the canvas matches the image boundaries exactly, the user is physically prevented from drawing outside the photo workspace.
- **Camera lock configuration**: Locked the tldraw camera options programmatically:
  * \`editor.setCameraOptions({ isLocked: true })\`
  * \`editor.setCamera({ x: 0, y: 0, z: 1 })\`
  This disables all mouse scrolling, wheel zooming, trackpad panning, and touch pinch actions, providing a solid, static canvas overlays experience.
- **Dropped zoom/pan complexity**: Stripped custom mouse-drag listeners, pinch zoom scale hooks, and pan offset transformations to keep the image centered and stable in the editor.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with tldraw fixed camera details!");
