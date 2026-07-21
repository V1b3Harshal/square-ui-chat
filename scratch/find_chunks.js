const fs = require('fs');
const readline = require('readline');

async function findChunks() {
  const logPath = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\.system_generated\\logs\\transcript_full.jsonl';
  const fileStream = fs.createReadStream(logPath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lineNum = 0;
  for await (const line of rl) {
    lineNum++;
    if (line.includes('chat-conversation-view.tsx')) {
      try {
        const obj = JSON.parse(line);
        console.log(`Line ${lineNum}: type=${obj.type}, status=${obj.status}`);
        if (obj.tool_calls) {
          obj.tool_calls.forEach(tc => {
            console.log(`  Tool Call: ${tc.name}`);
          });
        }
      } catch (e) {
        console.log(`Line ${lineNum} (unparsable): contains path`);
      }
    }
  }
}

findChunks();
