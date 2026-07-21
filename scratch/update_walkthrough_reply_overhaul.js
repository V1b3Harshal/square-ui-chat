const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 21. Telegram-Style Swipe-to-Reply & Desktop Gestures
- **Swipe-to-Reply (Left Swipe)**: Overhauled mobile touch events inside \`components/chat/chat-message.tsx\`. Dragging a message to the left now translates the bubble smoothly by up to \`70px\` and reveals a circular reply arrow badge sliding in from the right.
- **Haptic Vibration Tick**: Triggers a native haptic tick (\`navigator.vibrate(10)\`) when dragging past the threshold, exactly replicating native Android client feel.
- **Double-Click Shortcut (Desktop)**: Double-clicking any message bubble on desktop now instantly triggers the reply composer.
- **Dynamic Reply Names**: Passed the correct sender name dynamically inside \`ReplyTo\`. Tapping reply to an incoming message now displays their actual profile name (e.g. "Navyaaa") in the preview and bubble headers instead of a fallback string.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with Telegram swipe gesture details!");
