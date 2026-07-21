const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Perform a simpler replacement
const targetPart = "### 7. Instant Chat Room Loading & Inline Spinner";
if (content.includes(targetPart)) {
  const lines = content.split('\n');
  const index = lines.findIndex(l => l.includes(targetPart));
  if (index !== -1) {
    // Replace the next 4 lines starting at index
    lines.splice(index, 4, 
      "### 7. Instant Chat Room Loading (No Indicators)",
      "- **Removed Full-Screen Overlay**: Completely eliminated the laggy \"Decrypting chat logs...\" full-screen loading overlay when clicking or switching chats.",
      "- **Instant Headers & Viewport**: Tapping a chat opens the header details, message logs panel, and compose capsule instantly.",
      "- **No Loader Flashes**: Removed all spinners and loading animations from the main chat box log viewport, letting messages render instantly once loaded for a snappy, high-fidelity experience."
    );
    content = lines.join('\n');
  }
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated successfully!");
