const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/attachment-drawer.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Replace the outer grid wrapper with flex justify-around
const targetGrid = `<div className="grid grid-cols-5 gap-1.5 pt-1">`;
const replacementFlex = `<div className="flex justify-around items-center w-full pt-1 pb-1 px-1">`;

if (content.includes(targetGrid)) {
  content = content.replace(targetGrid, replacementFlex);
  console.log("Outer container updated to flex layout!");
} else {
  console.error("Target grid container not found!");
}

// 2. Add fixed width and shrink-0 to each button to preserve alignment
const targetBtnStyle = `className="flex flex-col items-center gap-1 hover:opacity-90 active:scale-95 transition-all text-center"`;
const replacementBtnStyle = `className="flex flex-col items-center gap-1 hover:opacity-90 active:scale-95 transition-all text-center w-14 shrink-0"`;

// Since there are 5 identical matches, we will replace all occurrences
if (content.includes(targetBtnStyle)) {
  content = content.split(targetBtnStyle).join(replacementBtnStyle);
  console.log("All button classes updated with spacing!");
} else {
  console.error("Target button styling not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Drawer horizontal spacing updates complete!");
