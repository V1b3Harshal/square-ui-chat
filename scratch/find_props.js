const fs = require('fs');
const readline = require('readline');

async function findProps() {
  const logPath = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\.system_generated\\logs\\transcript_full.jsonl';
  const fileStream = fs.createReadStream(logPath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let index = 0;
  for await (const line of rl) {
    index++;
    if (line.includes('interface ChatConversationViewProps')) {
      console.log(`Match at line ${index}:`);
      // print a snippet of the line around the match
      const startIdx = line.indexOf('interface ChatConversationViewProps');
      console.log(line.substring(startIdx - 100, startIdx + 800));
      console.log("----------------------------------------");
    }
  }
}

findProps();
