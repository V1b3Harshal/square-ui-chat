const fs = require('fs');

const path = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\walkthrough.md';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const addition = `
### 60. Optimistic Message Duplication Fix
- **Race Condition Resolved**: Corrected a microsecond rendering race condition where a sent message showed twice briefly. The local database insertion triggers the realtime WebSockets insert handler before the HTTP fetch response resolves on the client. 
- **Atomic State Replacement**: The realtime \`INSERT\` callback inside \`components/chat/chat-main.tsx\` now check if the incoming message is from the current user. If so, it instantly matches and replaces the local optimistic/temporary message (\`temp-...\`) with the actual database message, ensuring a smooth, flicker-free message delivery.
`;

content = content + addition;
fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Walkthrough updated with duplicate fix details!");
