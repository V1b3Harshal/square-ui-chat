const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = "\n### 104. Precise Vector-to-Canvas Image Alignments\n- **Fixed Bounds Shape Exporter**: Passed `bounds: new Box(0, 0, fitDims.width, fitDims.height)` and `padding: 0` into the `editor.toImage` exports. This aligns the exported PNG sizes perfectly to the active layout boundaries, removing scaling/position shifting when returning to Main View.\n- **Prevented Closure Stale State**: Introduced `drawLiveBlurRef` to capture the latest component state values (`fitDims`, `baseImageEl`) inside tldraw store update callbacks, solving the frozen closure bug and enabling real-time live blur updates under the cursor.\n";

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with accurate export details!");
