const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Replace the bubble padding and min-width configuration
const targetStyle = `                  "pt-2 pb-[21px] px-3.5",
                  (message.reaction || message.aiReaction) ? "min-w-[76px]" : "min-w-[64px]"`;

const replacementStyle = `                  "pt-1.5 pb-[18px] px-2.5",
                  (message.reaction || message.aiReaction) ? "min-w-[60px]" : "min-w-[44px]"`;

if (content.includes(targetStyle)) {
  content = content.replace(targetStyle, replacementStyle);
  console.log("Bubble padding styles optimized!");
} else {
  console.error("Target padding styles block not found!");
}

// 2. Replace the inline-block spacer widths inside the text paragraph
const targetSpacer = `                        width: isUser 
                          ? (message.isEdited ? "82px" : "62px") 
                          : (message.isEdited ? "68px" : "48px"),`;

const replacementSpacer = `                        width: isUser 
                          ? (message.isEdited ? "70px" : "44px") 
                          : (message.isEdited ? "56px" : "30px"),`;

if (content.includes(targetSpacer)) {
  content = content.replace(targetSpacer, replacementSpacer);
  console.log("Inline spacer widths optimized!");
} else {
  console.error("Target spacer block not found!");
}

// 3. Adjust the absolute positioning of the timestamp container
const targetTimePosition = `            const timePosition = isUser ? "right-[10px]" : "left-[10px]";
            return (
              <div 
                className={cn(
                  "absolute bottom-[3.5px] flex items-center gap-1 z-20 select-none pointer-events-none",
                  timePosition
                )}
              >`;

const replacementTimePosition = `            const timePosition = isUser ? "right-[7px]" : "left-[7px]";
            return (
              <div 
                className={cn(
                  "absolute bottom-[2.5px] flex items-center gap-1 z-20 select-none pointer-events-none",
                  timePosition
                )}
              >`;

if (content.includes(targetTimePosition)) {
  content = content.replace(targetTimePosition, replacementTimePosition);
  console.log("Timestamp coordinates optimized!");
} else {
  console.error("Target timestamp coordinate block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx bubble shrinkage complete!");
