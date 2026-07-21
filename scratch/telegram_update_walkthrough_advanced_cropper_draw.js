const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 74. Advanced Cropping & Sketch Drawing Studio
- **Advanced Cropper Integration**: Replaced base crop engines with \`react-advanced-cropper\`. This provides manual drag-to-crop corners, automatic scale calculations, aspect locks, and dynamic stencil grids.
- **Sketches and Doodles**: Integrated \`react-canvas-draw\`. Toggling to the "Draw" tab exposes a drawing layer directly over the photo, supporting custom brush radius sliders, color palette selections, clear actions, and canvas undo steps.
- **Transformed Layer Merging**: Programmed canvas math matrices that combine the cropped base image (with rotation/flips) and the drawing canvas overlay into a single high-resolution image output.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with advanced cropper and draw studio details!");
