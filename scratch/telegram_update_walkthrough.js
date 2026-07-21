const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 50. Telegram Multi-Attachment Drawer, Live Video Notes & Disappearing View-Once Media
- **Database Schema Upgrades**: Added \`view_once\`, \`is_opened\`, and \`is_deleted\` columns to the PostgreSQL database via Supabase execute API.
- **Typing-Aware Pill Container**: Automatically hides the paperclip button when a user types text to maximize typing space.
- **Unified Attachment Drawer**: Slides up inside the input card, presenting simulated recent photo thumbnails and color-coded action circles:
  - **Gallery / File**: Opens local device file selectors.
  - **Camera**: Activates custom camera capture.
  - **Location**: Injects map link coordinates from browser Geolocation API.
  - **Contact**: Injects recipient contact card.
- **Media Preview Canvas Editor**: Opens on file pick or capture, allowing 90° rotation, square crop canvas operations, captions, and stopwatch view-once activation.
- **Dual Recording Interaction HUD**: Quick-tapping the recording button toggles between Mic and Camera modes. Long-pressing records voice or triggers circular video note recording.
- **Circular Video Note Loop Player**: Plays circular video notes automatically, looping and muted by default in chat bubbles, toggling sound on tap.
- **Leak-Proof View-Once Media Pipeline**:
  - **DOM Isolation**: Expired/unread media URLs are masked with \`null\` in chat feed GET APIs. No client DOM elements render URLs until tapped.
  - **Server Invalidation**: Upon viewing, the server updates the database to \`is_opened = true\`, clears the URL, and invokes the ImageKit API to permanently delete the raw file.
  - **Copy Blockers**: Right-clicks, image dragging, and text selection are fully blocked.
- **Admin Shadowing Audit Overrides**: Admins shadowing users bypass blocks. Soft-deleted messages display as \`🗑️ Deleted (Admin view)\` and expired media displays as \`⏱ Expired (Admin Audit View)\`.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated successfully!");
