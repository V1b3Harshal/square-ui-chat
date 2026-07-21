const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 78. Drawing Tool Icon Upgraded to Pencil
- **Pencil Icon Integration**: Swapped the \`Paintbrush\` icon for a Lucide \`Pencil\` icon on the Main Menu draw option and the Draw sub-menu's brush size controls, matching the user guidelines.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with pencil icon details!");
