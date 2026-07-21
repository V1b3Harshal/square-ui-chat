const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 85. Header-based Reset and Simplified Crop Stencil
- **Relocated RESET Action**: Moved the "Reset" button to the header title bar, right next to the header close button in Crop Mode.
- **Removed Aspect-Ratio Toggle**: Removed the redundant aspect-ratio crop button from the bottom toolbar, letting \`react-mobile-cropper\` handle automatic boundaries on screen.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with header reset details!");
