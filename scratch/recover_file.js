const fs = require('fs');
const readline = require('readline');

async function recover() {
  const logPath = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\.system_generated\\logs\\transcript_full.jsonl';
  const fileStream = fs.createReadStream(logPath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lastCodeContent = null;

  for await (const line of rl) {
    try {
      const obj = JSON.parse(line);
      // Look for write_to_file tool calls targeting chat-conversation-view.tsx
      if (obj.tool_calls) {
        for (const tc of obj.tool_calls) {
          if (tc.name === 'write_to_file' && tc.args && tc.args.TargetFile && tc.args.TargetFile.endsWith('chat-conversation-view.tsx')) {
            lastCodeContent = tc.args.CodeContent;
          }
        }
      }
      // Also check responses from replacing content if any contained the full file
      if (obj.content && obj.content.includes && obj.content.includes('export function ChatConversationView')) {
        // Just keeping track of match in case
      }
    } catch (e) {}
  }

  if (lastCodeContent) {
    fs.writeFileSync('c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx', lastCodeContent, 'utf8');
    console.log("Successfully recovered chat-conversation-view.tsx from transcript!");
  } else {
    console.log("Could not find full write_to_file for chat-conversation-view.tsx in transcript.");
  }
}

recover();
