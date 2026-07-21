const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Redesign bubble shapes (pointed tails) and padding
const targetBubbleStyle = `          className={cn(
            "relative transition-all duration-150 cursor-pointer select-none rounded-2xl",
            message.isSticker || isEmojiOnly
              ? "bg-transparent p-0 shadow-none border-0"
              : cn(
                  isUser
                    ? "rounded-tr-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]"
                    : "rounded-tl-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]",
                  bubbleBgClass,
                  bubbleTextClass,
                  "pt-1.5 pb-[18px] px-2.5",
                  (message.reaction || message.aiReaction) ? "min-w-[60px]" : "min-w-[44px]"
                )
          )}`;

const replacementBubbleStyle = `          className={cn(
            "relative transition-all duration-150 cursor-pointer select-none rounded-2xl",
            message.isSticker || isEmojiOnly
              ? "bg-transparent p-0 shadow-none border-0"
              : cn(
                  isUser
                    ? "rounded-br-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]"
                    : "rounded-bl-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]",
                  bubbleBgClass,
                  bubbleTextClass,
                  "pt-1.5 pb-[19px] px-3",
                  (message.reaction || message.aiReaction) ? "min-w-[68px]" : "min-w-[52px]"
                )
          )}`;

if (content.includes(targetBubbleStyle)) {
  content = content.replace(targetBubbleStyle, replacementBubbleStyle);
  console.log("Bubble shapes updated!");
} else {
  console.error("Target bubble style not found!");
}

// 2. Overhaul text paragraph to use inline spacer globally (time on bottom-right for both)
const targetParagraph = `                <div className="flex flex-col gap-1">
                  <p 
                    className={cn(
                      "text-[15px] leading-[1.45] font-normal whitespace-pre-wrap break-words relative",
                      !isUser && (message.isEdited ? "pl-[52px]" : "pl-[34px]")
                    )}
                  >
                    {displayText}
                    {/* Inline-block spacer at the end of the text ONLY for outgoing messages (since timestamp is right-aligned) */}
                    {isUser && (
                      <span 
                        className="inline-block align-middle select-none pointer-events-none" 
                        style={{ 
                          width: message.isEdited ? "68px" : "44px",
                          height: "1px"
                        }} 
                      />
                    )}
                  </p>`;

const replacementParagraph = `                <div className="flex flex-col gap-1">
                  <p className="text-[15px] leading-[1.45] font-normal whitespace-pre-wrap break-words relative">
                    {displayText}
                    {/* Inline-block spacer at the end of the text to reserve space for the absolute timestamp and ticks */}
                    <span 
                      className="inline-block align-middle select-none pointer-events-none" 
                      style={{ 
                        width: isUser 
                          ? (message.isEdited ? "68px" : "44px") 
                          : (message.isEdited ? "56px" : "32px"),
                        height: "1px"
                      }} 
                    />
                  </p>`;

if (content.includes(targetParagraph)) {
  content = content.replace(targetParagraph, replacementParagraph);
  console.log("Paragraph component text flow updated!");
} else {
  console.error("Target paragraph block not found!");
}

// 3. Move timestamp positioning to always be right-[10px] for both
const targetTimePosition = '            const timePosition = isUser ? "right-[10px]" : "left-[10px]";';
const replacementTimePosition = '            const timePosition = "right-[10px]";';

if (content.includes(targetTimePosition)) {
  content = content.replace(targetTimePosition, replacementTimePosition);
  console.log("Time position set to bottom-right for both!");
} else {
  console.error("Target time position statement not found!");
}

// 4. Move reaction badge position to always be left-[8px] for both
const targetBadgePosition = '            const badgePosition = isUser ? "left-[-6px]" : "right-[-6px]";';
const replacementBadgePosition = '            const badgePosition = "left-[8px]";';

if (content.includes(targetBadgePosition)) {
  content = content.replace(targetBadgePosition, replacementBadgePosition);
  console.log("Reaction badge position set to bottom-left for both!");
} else {
  console.error("Target badge position statement not found!");
}

// 5. Update badge vertical offset to bottom-[-10px] for deeper overlap
const targetBadgeContainer = `              <div
                className={cn(
                  "absolute bottom-[-8px] z-30 flex items-center select-none animate-in zoom-in-75 duration-150",
                  badgePosition
                )}
              >`;

const replacementBadgeContainer = `              <div
                className={cn(
                  "absolute bottom-[-10px] z-30 flex items-center select-none animate-in zoom-in-75 duration-150",
                  badgePosition
                )}
              >`;

if (content.includes(targetBadgeContainer)) {
  content = content.replace(targetBadgeContainer, replacementBadgeContainer);
}

const targetSingleBadgeContainer = `              <div
                className={cn(
                  "absolute bottom-[-8px] z-30 size-[22px] rounded-full shadow-sm flex items-center justify-center select-none animate-in zoom-in-75 duration-150",
                  isUserReaction 
                    ? userReactionBgClass 
                    : partnerReactionBgClass,
                  badgePosition
                )}
              >`;

const replacementSingleBadgeContainer = `              <div
                className={cn(
                  "absolute bottom-[-10px] z-30 size-[22px] rounded-full shadow-sm flex items-center justify-center select-none animate-in zoom-in-75 duration-150",
                  isUserReaction 
                    ? userReactionBgClass 
                    : partnerReactionBgClass,
                  badgePosition
                )}
              >`;

if (content.includes(targetSingleBadgeContainer)) {
  content = content.replace(targetSingleBadgeContainer, replacementSingleBadgeContainer);
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram layout redesign complete!");
