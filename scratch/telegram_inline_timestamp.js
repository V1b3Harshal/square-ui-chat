const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Replace the paragraph content block to include inline timestamp when reactions are absent
const targetParagraph = `                <div className="flex flex-col gap-1">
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

const replacementParagraph = `                <div className="flex flex-col gap-1">
                  <p className="text-[15px] leading-[1.45] font-normal whitespace-pre-wrap break-words relative">
                    {displayText}
                    {!hasReaction && (
                      <span className={cn("inline-flex items-center gap-0.5 ml-2 select-none align-baseline text-[9.5px] translate-y-[1px] font-normal", timestampTextClass)}>
                        {message.isEdited && (
                          <span className={cn("mr-[2px]", editedTextClass)}>edited</span>
                        )}
                        <span>{formattedTime}</span>
                        {isUser && (
                          message.isRead ? (
                            <CheckCheck className="size-[12px] text-sky-400 dark:text-sky-400 animate-in zoom-in-75 slide-in-from-left-1 duration-200" />
                          ) : (
                            <Check className="size-[12px] text-chat-sent-fg/40" />
                          )
                        )}
                      </span>
                    )}
                    {hasReaction && (
                      <span 
                        className="inline-block align-middle select-none pointer-events-none" 
                        style={{ 
                          width: isUser 
                            ? (message.isEdited ? "68px" : "44px") 
                            : (message.isEdited ? "56px" : "32px"),
                          height: "1px"
                        }} 
                      />
                    )}
                  </p>`;

if (content.includes(targetParagraph)) {
  content = content.replace(targetParagraph, replacementParagraph);
  console.log("Paragraph body updated with inline timestamp!");
} else {
  console.error("Target paragraph block not matched!");
}

// 2. Update absolute timestamp block to check for hasReaction
const targetAbsoluteTime = `          {/* Timestamp on the opposite corner of reactions */}
          {(!message.isSticker && !isEmojiOnly) && (() => {
            const hasReaction = !!(message.reaction || message.aiReaction);
            const timePosition = hasReaction ? "right-[9px]" : "right-[8px]";
            const bottomOffset = hasReaction ? "bottom-[6px]" : "bottom-[4px]";
            return (
              <div 
                className={cn(
                  "absolute flex items-center gap-1 z-20 select-none pointer-events-none",
                  bottomOffset,
                  timePosition
                )}
              >
                {message.isEdited && (
                  <span className={cn("text-[9.5px] font-normal tracking-tight mr-[1px]", editedTextClass)}>
                    edited
                  </span>
                )}
                <span className={cn("text-[9.5px] font-normal tracking-tight", timestampTextClass)}>
                  {formattedTime}
                </span>
                {isUser && (
                  message.isRead ? (
                    <CheckCheck className="size-[13px] text-sky-400 dark:text-sky-400 animate-in zoom-in-75 slide-in-from-left-1 duration-200" />
                  ) : (
                    <Check className="size-[13px] text-chat-sent-fg/40" />
                  )
                )}
              </div>
            );
          })()}`;

const replacementAbsoluteTime = `          {/* Timestamp on the opposite corner of reactions (only when reactions exist) */}
          {(!message.isSticker && !isEmojiOnly && hasReaction) && (() => {
            const timePosition = "right-[9px]";
            const bottomOffset = "bottom-[6px]";
            return (
              <div 
                className={cn(
                  "absolute flex items-center gap-1 z-20 select-none pointer-events-none",
                  bottomOffset,
                  timePosition
                )}
              >
                {message.isEdited && (
                  <span className={cn("text-[9.5px] font-normal tracking-tight mr-[1px]", editedTextClass)}>
                    edited
                  </span>
                )}
                <span className={cn("text-[9.5px] font-normal tracking-tight", timestampTextClass)}>
                  {formattedTime}
                </span>
                {isUser && (
                  message.isRead ? (
                    <CheckCheck className="size-[13px] text-sky-400 dark:text-sky-400 animate-in zoom-in-75 slide-in-from-left-1 duration-200" />
                  ) : (
                    <Check className="size-[13px] text-chat-sent-fg/40" />
                  )
                )}
              </div>
            );
          })()}`;

if (content.includes(targetAbsoluteTime)) {
  content = content.replace(targetAbsoluteTime, replacementAbsoluteTime);
  console.log("Absolute timestamp block updated!");
} else {
  console.error("Target absolute timestamp block not matched!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx inline timestamp styling complete!");
