const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 98. Vertical RGB Color Gradient Slider Picker
- **Hue-Gradient Bar**: Integrated a vertical sliding RGB hue bar rendering a linear spectrum from red, yellow, green, cyan, blue, magenta, back to red.
- **Real-Time Color Extraction**: Calculates position offsets from Touch / Mouse events to map the selection (0% - 100%) to HSL and converts it to a standard Hex string via \`hslToHex\`.
- **Dynamic tldraw Theme Injector**: Maps the selected hue to the closest tldraw palette slot (e.g. \`red\`, \`green\`, \`blue\`) using Euclidean distance and dynamically overrides that slot's hex definition inside the editor:
  * \`editor.updateTheme(updatedTheme)\`
  This enables full, high-fidelity custom color drawing in the active editor screen and preserves original colors across different slots without bleeding.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with RGB slider details!");
