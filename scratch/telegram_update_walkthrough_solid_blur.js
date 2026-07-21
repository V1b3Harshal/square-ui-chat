const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = "\n### 103. Solid Opaque Censor Blur Brush\n- **Opaque Blur Masking**: Shifted to a solid-boundary compositing technique using a temporary canvas to pre-render a heavily blurred photo (`blur(20px)`).\n- **Clipped Mask rendering**: Draws the solid paths as a pure mask, setting `globalCompositeOperation = 'source-in'` before copying the pre-rendered blur canvas. This makes the stroke boundary sharp and the contents inside fully blurred, creating an opaque censor bar that completely hides details like faces or text.\n- **Increased Blur Amount**: Stepped up the blur amount from 8px to a heavy 20px blur in both drawing overlays, preview masks, and final outputs.\n";

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with solid blur details!");
