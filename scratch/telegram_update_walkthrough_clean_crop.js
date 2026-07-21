const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 84. Simplified Crop Toolbar
- **Cleaned redundant buttons**: Removed the manual rotate and horizontal/vertical flip buttons from the Crop tab footer toolbar, leaving layout controls entirely to the native gestures of \`react-mobile-cropper\`.
- **Streamlined code states**: Cleaned up the local \`flipH\` and \`flipV\` states and handler declarations.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with clean crop details!");
