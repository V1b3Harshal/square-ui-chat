const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 82. Dynamic aspect-fit and flex-grow preview expansion
- **Removed aspect-square Lock**: Replaced the static square box with a \`flex-grow flex-1\` container, allowing the image viewer to expand to 100% height.
- **getFitDimensions aspect-ratio Math**: Added responsive fit boundary calculations that compute matching height/width dimensions for both the photo and doodle overlays, eliminating black borders and image distortion.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with aspect-fit details!");
