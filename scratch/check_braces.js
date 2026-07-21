const fs = require('fs');
const content = fs.readFileSync('components/chat/chat-main.tsx', 'utf8');

// Simple regex search for <div and </div tags
const openDivs = (content.match(/<div(\s|>|$)/g) || []).length;
const closeDivs = (content.match(/<\/div>/g) || []).length;

console.log(`Total <div: ${openDivs}, Total </div: ${closeDivs}`);

// Let's print out lines where we change divs to trace the mismatch
let openCount = 0;
let lines = content.split('\n');
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const o = (line.match(/<div(\s|>|$)/g) || []).length;
  const c = (line.match(/<\/div>/g) || []).length;
  if (o > 0 || c > 0) {
    openCount += o - c;
    if (i >= 1100 && i <= 1400) {
      console.log(`${i+1}: net=${openCount} (+${o} -${c}) | ${line.trim().slice(0, 100)}`);
    }
  }
}
