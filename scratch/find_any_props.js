const fs = require('fs');
const path = require('path');
const readline = require('readline');

const brainDir = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain';

async function searchAll() {
  const dirs = fs.readdirSync(brainDir).filter(name => {
    return fs.statSync(path.join(brainDir, name)).isDirectory() && name !== 'tempmediaStorage';
  });

  console.log(`Found ${dirs.length} conversation logs to search.`);

  for (const d of dirs) {
    const logFile = path.join(brainDir, d, '.system_generated', 'logs', 'transcript_full.jsonl');
    if (!fs.existsSync(logFile)) continue;

    const fileStream = fs.createReadStream(logFile);
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity
    });

    for await (const line of rl) {
      if (line.includes('interface ChatConversationViewProps') && line.includes('onEditSubmit')) {
        console.log(`Found props in log folder: ${d}`);
        const idx = line.indexOf('interface ChatConversationViewProps');
        console.log(line.substring(idx, idx + 1500));
        return; // found the match, terminate
      }
    }
  }
  console.log("Finished search. No match containing both keys found.");
}

searchAll();
