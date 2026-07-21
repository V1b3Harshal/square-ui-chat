const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Replace Smile button class (specifically targeted around line 1447)
const smileTarget = `                  className={cn(
                    "p-2 hover:bg-muted/80 rounded-full shrink-0 text-muted-foreground transition-colors",
                    showStickerMenu && "text-primary bg-primary/10"
                  )}`;

const smileReplacement = `                  className={cn(
                    "p-2 rounded-full shrink-0 text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1] transition-colors bg-transparent",
                    showStickerMenu && "text-primary"
                  )}`;

if (content.includes(smileTarget)) {
  content = content.replace(smileTarget, smileReplacement);
  console.log("Smile button hover style updated successfully!");
} else {
  console.error("Smile button hover style target not found!");
}

// 2. Replace Cancel Reply button class (specifically targeted around line 1418)
const cancelReplyTarget = `                className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-full shrink-0"`;
const cancelReplyReplacement = `                className="p-1 hover:text-destructive text-muted-foreground transition-colors bg-transparent shrink-0"`;

if (content.includes(cancelReplyTarget)) {
  content = content.replace(cancelReplyTarget, cancelReplyReplacement);
  console.log("Cancel reply button hover style updated successfully!");
} else {
  console.error("Cancel reply button hover style target not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Remaining cleanups done!");
