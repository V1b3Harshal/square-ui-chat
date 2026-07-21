const fs = require('fs');
const readline = require('readline');

async function findViewFileCalls() {
  const logPath = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\.system_generated\\logs\\transcript_full.jsonl';
  const fileStream = fs.createReadStream(logPath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lineNum = 0;
  for await (const line of rl) {
    lineNum++;
    if (line.includes('view_file') && line.includes('chat-conversation-view.tsx')) {
      try {
        const obj = JSON.parse(line);
        if (obj.tool_calls) {
          for (const tc of obj.tool_calls) {
            if (tc.name === 'view_file' && tc.args && tc.args.AbsolutePath && tc.args.AbsolutePath.endsWith('chat-conversation-view.tsx')) {
              console.log(`Line ${lineNum}: viewed range [${tc.args.StartLine}, ${tc.args.EndLine}]`);
            }
          }
        }
      } catch (e) {}
    }
  }
}

findViewFileCalls();
