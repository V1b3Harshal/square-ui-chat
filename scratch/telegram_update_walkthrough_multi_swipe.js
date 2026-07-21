const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 87. Multi-Photo Swiping & Visual Doodle Toolbars
- **Multi-File Selection & Swipe**: Enabled batch file uploads on the input element. Integrated touch-swipe gestures (\`onTouchStart\`, \`onTouchEnd\`) and desktop navigation chevron arrows to allow swiping left/right through selected media seamlessly.
- **Simplified Parent Header**: Removed titles, undo, and redo actions from the Main Menu header. Only a clean Back/ArrowLeft icon remains to close and return to the attachment sheet.
- **Doodle Menu Redesign**:
  * Hides the top header title bar completely to focus space on drawing.
  * Added a left-aligned **Undo** button and right-aligned **Clear All** button in the canvas toolbar (removing redo).
  * Replaced footer texts with a bottom-left **X** (cross icon) and bottom-right **Check** (tick icon) to cancel or apply sketch modifications.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with multi-file and doodle details!");
