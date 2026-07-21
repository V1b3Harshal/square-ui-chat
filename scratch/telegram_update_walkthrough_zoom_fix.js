const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 89. Coordinate Normalization Drawing & Library Replacement
- **Replaced react-canvas-draw**: Removed the third-party drawing library completely to resolve its internal wheel event TypeError bugs.
- **Custom HTML5 Canvas Drawing Engine**: Implemented an optimized custom canvas drawing engine in React that supports dynamic, high-performance strokes.
- **Perfect Zoom-Doodle Coordinate Mapping**: Normalized coordinates using client rectangle dimension scaling:
  * \`scaleX = fitDims.width / rect.width\`
  * This matches mouse and touch cursors precisely with the drawing canvas across all zoom levels, keeping strokes perfectly aligned with the photo even when zoomed up to 600%.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with zoom draw details!");
