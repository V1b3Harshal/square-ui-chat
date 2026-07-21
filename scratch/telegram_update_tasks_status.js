const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\task.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Complete all tasks
content = content
  .replace("- [ ] Execute Database Schema", "- [x] Execute Database Schema")
  .replace("- [ ] Implement API handlers", "- [x] Implement API handlers")
  .replace("- [ ] Add typing-aware layout", "- [x] Add typing-aware layout")
  .replace("- [ ] Create the Attachment Drawer", "- [x] Create the Attachment Drawer")
  .replace("- [ ] Create the Client-Side Media Editor", "- [x] Create the Client-Side Media Editor")
  .replace("- [ ] Develop the Dual-Mode voice", "- [x] Develop the Dual-Mode voice")
  .replace("- [ ] Implement circular video notes", "- [x] Implement circular video notes")
  .replace("- [ ] Run automated type checks", "- [x] Run automated type checks");

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("task.md checklist updated successfully!");
