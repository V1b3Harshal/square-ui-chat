const fs = require('fs');

const path = 'scratch/ChatMessageCell.java';
if (!fs.existsSync(path)) {
  console.error("File not found!");
  process.exit(1);
}

const lines = fs.readFileSync(path, 'utf8').split('\n');
console.log("Total lines in ChatMessageCell.java: " + lines.length);

function findKeywords(keywords) {
  console.log("\n=== Searching for keywords: " + keywords.join(", ") + " ===");
  let count = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = keywords.some(k => line.includes(k));
    if (match) {
      console.log(`Line ${i + 1}: ${line.trim()}`);
      count++;
      if (count >= 30) {
        console.log("...truncated search results...");
        break;
      }
    }
  }
}

// 1. Search for reactions layout drawing and positioning
findKeywords(['drawReactions', 'reactionsLayout', 'ReactionsLayout', 'reaction']);

// 2. Search for bubble drawing/tail path coordinates
findKeywords(['drawBubbleTail', 'drawBubble', 'bubblePath', 'bubbleTail']);

// 3. Search for time and ticks rendering positioning
findKeywords(['drawTime', 'drawTicks', 'timeWidth', 'timeLayout']);
