const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 88. Real-time Zoom and Pan in Doodle Mode
- **Multi-Touch Pinch-to-Zoom**: Enabled two-finger pinch gestures to zoom the drawing canvas up to 600%. Single-finger strokes are disabled while pinching to avoid accidental marks.
- **Desktop Zoom & Pan Controls**: Added mouse scroll wheel zooming and right-click or Shift-drag gesture controls to pan around the zoomed image on desktop.
- **Zoom Reset overlay Indicator**: Renders an interactive zoom percentage pill (e.g. \`Reset Zoom (200%)\`) at the top right of the viewport, which restores default scale ratios instantly.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with zoom and pan details!");
