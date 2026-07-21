const fs = require('fs');

const path = 'scratch/ReactionsLayoutInBubble.java';
if (!fs.existsSync(path)) {
  console.log("File not found!");
  process.exit(1);
}

const lines = fs.readFileSync(path, 'utf8').split('\n');
console.log("Total lines in ReactionsLayoutInBubble.java: " + lines.length);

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

// Search for sizes, layout paddings and avatar rendering inside the pill
findKeywords(['draw', 'paint', 'measure', 'avatar', 'counter', 'height', 'width']);
