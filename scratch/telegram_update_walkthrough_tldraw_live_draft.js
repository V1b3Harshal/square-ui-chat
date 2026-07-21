const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = "\n### 105. Real-Time Active Draft Blur Painting\n- **Direct Store Queries for Draft Lines**: Changed `drawLiveBlur` to query `editor.store.allRecords()` instead of `editor.getCurrentPageShapes()`. This retrieves active sketch/draft shapes while the user is actively dragging the cursor, allowing the live censor blur canvas trail to render in real-time as they paint.\n";

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with draft rendering details!");
