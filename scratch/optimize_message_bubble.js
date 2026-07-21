const fs = require('fs');

const path = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Replace the outer className conditional padding block
const targetClassName = `          className={cn("rounded-2xl px-3.5 pt-2 relative transition-all duration-150 cursor-pointer select-none",
            (message.reaction || message.aiReaction) 
              ? (isShortSingleLine ? "pb-[22px]" : "pb-[28px]") 
              : (isShortSingleLine ? "pb-[16px]" : "pb-[22px]"),
            message.isSticker || isEmojiOnly
               ? "bg-transparent p-0 shadow-none border-0" 
              : cn(
                  isUser 
                    ? "rounded-tr-none shadow-[0_1px_0.5px_rgba(0,0,0,0.13)] hover:brightness-[0.98]" 
                    : "rounded-tl-none shadow-[0_1px_0.5px_rgba(0,0,0,0.13)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]",
                  bubbleBgClass,
                  bubbleTextClass,
                  (message.reaction || message.aiReaction) ? "min-w-[72px]" : "min-w-[56px]"
                )
          )}`;

const replacementClassName = `          className={cn(
            "relative transition-all duration-150 cursor-pointer select-none rounded-2xl",
            message.isSticker || isEmojiOnly
              ? "bg-transparent p-0 shadow-none border-0"
              : cn(
                  isUser
                    ? "rounded-tr-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]"
                    : "rounded-tl-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]",
                  bubbleBgClass,
                  bubbleTextClass,
                  "pt-2 pb-[21px] px-3.5",
                  (message.reaction || message.aiReaction) ? "min-w-[76px]" : "min-w-[64px]"
                )
          )}`;

if (content.includes(targetClassName)) {
  content = content.replace(targetClassName, replacementClassName);
  console.log("Outer bubble class replaced!");
} else {
  console.error("Target className block not found!");
}

// 2. Replace the message content text paragraph
const targetParagraph = `                <div className="flex flex-col gap-1">
                  <p className="text-[15px] leading-[1.45] font-normal whitespace-pre-wrap">{displayText}</p>`;

const replacementParagraph = `                <div className="flex flex-col gap-1">
                  <p className="text-[15px] leading-[1.45] font-normal whitespace-pre-wrap break-words relative">
                    {displayText}
                    {/* Inline-block spacer at the end of the text to reserve space for the absolute timestamp and ticks */}
                    <span 
                      className="inline-block align-middle select-none pointer-events-none" 
                      style={{ 
                        width: isUser 
                          ? (message.isEdited ? "82px" : "62px") 
                          : (message.isEdited ? "68px" : "48px"),
                        height: "1px"
                      }} 
                    />`;

if (content.includes(targetParagraph)) {
  content = content.replace(targetParagraph, replacementParagraph);
  console.log("Message content text paragraph replaced!");
} else {
  console.error("Target paragraph block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx optimized successfully!");
