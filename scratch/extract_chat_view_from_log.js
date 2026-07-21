const fs = require('fs');
const readline = require('readline');

async function extract() {
  const logPath = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\.system_generated\\logs\\transcript_full.jsonl';
  const fileStream = fs.createReadStream(logPath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lineNum = 0;
  for await (const line of rl) {
    lineNum++;
    // Look for tool responses of view_file that contain the props interface and edit submit callback
    if (line.includes('interface ChatConversationViewProps') && line.includes('onEditSubmit') && line.includes('\"output\"')) {
      console.log(`Found candidate at log line ${lineNum}`);
      try {
        const obj = JSON.parse(line);
        // The file content is in obj.content or similar
        const output = obj.content || (obj.tool_calls && obj.tool_calls[0] && obj.tool_calls[0].output);
        if (output) {
          fs.writeFileSync('scratch/extracted_view.txt', output, 'utf8');
          console.log("Dumped candidate output to scratch/extracted_view.txt");
          return;
        }
      } catch (e) {
        console.error("Parse error:", e);
      }
    }
  }
  console.log("Extraction complete.");
}

extract();
