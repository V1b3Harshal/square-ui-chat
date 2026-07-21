const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = "\n### 106. Hiding Tldraw Production Watermark\n- **Injected Watermark Style Overrides**: Appended strict display overrides (`display: none !important`, `visibility: hidden !important`) targeting the watermark element containers and the test ID `tl-watermark-unlicensed`. This keeps drawing overlays looking fully clean and brand-free.\n";

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with watermark details!");
