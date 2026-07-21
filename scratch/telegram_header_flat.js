const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Target the floating header wrapper
const targetHeader = `      {/* ── Floating Header Bar ── */}
      <div className="flex flex-col mx-0 mt-0 md:mx-2 md:mt-2 rounded-none md:rounded-[16px] border-x-0 border-t-0 md:border border-border/20 bg-background/80 dark:bg-zinc-950/80 backdrop-blur-md z-30 shrink-0">`;

const replacementHeader = `      {/* ── Flat Header Bar ── */}
      <div className="flex flex-col w-full border-b border-border/20 bg-background dark:bg-zinc-950 z-30 shrink-0">`;

if (content.includes(targetHeader)) {
  content = content.replace(targetHeader, replacementHeader);
  console.log("Floating header flattened!");
} else {
  console.error("Target header block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram header flattening complete!");
