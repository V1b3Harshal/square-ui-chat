const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 48. Textarea Focus Expansion & Dynamic Height Synchronization
- **Standard Default Rows**: Added \`rows={1}\` attribute to the native HTML \`<textarea />\` tag inside \`components/chat/chat-conversation-view.tsx\`. This tells browsers to compute its default height based on a single line instead of standard multi-line values.
- **Removed State Conflicts**: Removed the hardcoded inline style \`style={{ height: "36px" }}\` from React's rendering flow, avoiding layout recalculation overrides.
- **State-driven Height Synchronization Hook**: Implemented a dedicated \`useEffect\` listener that coordinates the textarea element height on \`message\` changes. It updates the DOM directly:
  - Resets to \`auto\` height, reads the single-line \`scrollHeight\`, and assigns it to the element style.
  - Maintains a clean single line on focus and when typing first character.
  - Caps the vertical expansion cleanly at the \`120px\` maximum, enabling native scrolling when exceeded.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with textarea expansion details!");
