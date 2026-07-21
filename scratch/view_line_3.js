const fs = require('fs');
const readline = require('readline');

async function getLine3() {
  const logPath = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\69a20944-2e97-40fd-89c0-084749528054\\.system_generated\\logs\\transcript_full.jsonl';
  const fileStream = fs.createReadStream(logPath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lineNum = 0;
  for await (const line of rl) {
    lineNum++;
    if (lineNum === 3) {
      console.log(`Log line 3 is of length: ${line.length}`);
      try {
        const obj = JSON.parse(line);
        console.log("Keys:", Object.keys(obj));
        // Save the output/content value to see what it is
        const contentStr = obj.content || "";
        fs.writeFileSync('scratch/line_3_content.txt', contentStr, 'utf8');
        console.log("Line 3 content field written to scratch/line_3_content.txt");
      } catch (e) {
        console.error("JSON parse error:", e);
      }
      return;
    }
  }
}

getLine3();
