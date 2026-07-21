const fs = require('fs');
const path = require('path');
const readline = require('readline');

const brainDir = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain';

async function scan() {
  const dirs = fs.readdirSync(brainDir).filter(name => {
    return fs.statSync(path.join(brainDir, name)).isDirectory() && name !== 'tempmediaStorage';
  });

  for (const d of dirs) {
    const logFile = path.join(brainDir, d, '.system_generated', 'logs', 'transcript_full.jsonl');
    if (!fs.existsSync(logFile)) continue;

    const fileStream = fs.createReadStream(logFile);
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity
    });

    let lineNum = 0;
    for await (const line of rl) {
      lineNum++;
      if (line.includes('interface ChatConversationViewProps')) {
        // Log info
        console.log(`Folder: ${d}, Line: ${lineNum}`);
      }
    }
  }
}

scan();
