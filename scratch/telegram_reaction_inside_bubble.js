const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Update padding bottom to pb-[38px] when reaction is present
const targetPadding = `                  "pt-1.5 px-3",
                  (message.reaction || message.aiReaction) ? "pb-[25px]" : "pb-[19px]",`;

const replacementPadding = `                  "pt-1.5 px-3",
                  (message.reaction || message.aiReaction) ? "pb-[38px]" : "pb-[19px]",`;

if (content.includes(targetPadding)) {
  content = content.replace(targetPadding, replacementPadding);
  console.log("Padding bottom updated to pb-[38px]!");
} else {
  console.error("Target padding block not matched!");
}

// 2. Update reaction pill position from bottom-[-13px] to bottom-[6px] and left-[12px]
const targetReactions = `          {/* Circular/Overlapping Reaction Badges (Telegram-style pills) */}
          {(message.reaction || message.aiReaction) && (() => {
            const hasBoth = message.reaction && message.aiReaction;
            const badgePosition = "left-[8px]";

            if (hasBoth) {
              return (
                <div
                  className={cn(
                    "absolute bottom-[-13px] z-30 h-[26px] rounded-full shadow-[0_1.5px_2px_rgba(0,0,0,0.12)] flex items-center gap-1.5 px-2 py-0.5 select-none animate-in zoom-in-75 duration-150 border border-black/[0.05] dark:border-white/[0.05]",
                    userReactionBgClass,
                    badgePosition
                  )}
                >
                  <span className="text-[14px] leading-none select-none">{message.aiReaction} {message.reaction}</span>
                  <div className="flex -space-x-1.5 items-center shrink-0">
                    <span className="size-[18px] rounded-full bg-sky-500 text-white font-bold text-[9px] flex items-center justify-center shrink-0 border border-background dark:border-zinc-900">{partnerInitial}</span>
                    <span className="size-[18px] rounded-full bg-emerald-600 dark:bg-emerald-400 text-white dark:text-zinc-950 font-bold text-[9px] flex items-center justify-center shrink-0 border border-background dark:border-zinc-900">Y</span>
                  </div>
                </div>
              );
            }

            const isUserReaction = !!message.reaction;
            const singleReaction = message.reaction || message.aiReaction;
            return (
              <div
                className={cn(
                  "absolute bottom-[-13px] z-30 h-[26px] rounded-full shadow-[0_1.5px_2px_rgba(0,0,0,0.12)] flex items-center gap-1.5 px-2 py-0.5 select-none animate-in zoom-in-75 duration-150 border border-black/[0.05] dark:border-white/[0.05]",
                  isUserReaction ? userReactionBgClass : partnerReactionBgClass,
                  badgePosition
                )}
              >
                <span className="text-[14px] leading-none select-none">{singleReaction}</span>
                <span className={cn(
                  "size-[18px] rounded-full text-white font-bold text-[9.5px] flex items-center justify-center shrink-0 border border-background dark:border-zinc-900",
                  isUserReaction 
                    ? "bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950" 
                    : "bg-sky-500"
                )}>
                  {isUserReaction ? "Y" : partnerInitial}
                </span>
              </div>
            );
          })()}`;

const replacementReactions = `          {/* Circular/Overlapping Reaction Badges (Telegram-style pills) */}
          {(message.reaction || message.aiReaction) && (() => {
            const hasBoth = message.reaction && message.aiReaction;
            const badgePosition = "left-[12px]";

            if (hasBoth) {
              return (
                <div
                  className={cn(
                    "absolute bottom-[6px] z-30 h-[26px] rounded-full shadow-[0_1px_1.5px_rgba(0,0,0,0.08)] flex items-center gap-1.5 px-2 py-0.5 select-none animate-in zoom-in-75 duration-150 border border-black/[0.04] dark:border-white/[0.04]",
                    userReactionBgClass,
                    badgePosition
                  )}
                >
                  <span className="text-[14px] leading-none select-none">{message.aiReaction} {message.reaction}</span>
                  <div className="flex -space-x-1.5 items-center shrink-0">
                    <span className="size-[18px] rounded-full bg-sky-500 text-white font-bold text-[9px] flex items-center justify-center shrink-0 border border-background dark:border-zinc-900">{partnerInitial}</span>
                    <span className="size-[18px] rounded-full bg-emerald-600 dark:bg-emerald-400 text-white dark:text-zinc-950 font-bold text-[9px] flex items-center justify-center shrink-0 border border-background dark:border-zinc-900">Y</span>
                  </div>
                </div>
              );
            }

            const isUserReaction = !!message.reaction;
            const singleReaction = message.reaction || message.aiReaction;
            return (
              <div
                className={cn(
                  "absolute bottom-[6px] z-30 h-[26px] rounded-full shadow-[0_1px_1.5px_rgba(0,0,0,0.08)] flex items-center gap-1.5 px-2 py-0.5 select-none animate-in zoom-in-75 duration-150 border border-black/[0.04] dark:border-white/[0.04]",
                  isUserReaction ? userReactionBgClass : partnerReactionBgClass,
                  badgePosition
                )}
              >
                <span className="text-[14px] leading-none select-none">{singleReaction}</span>
                <span className={cn(
                  "size-[18px] rounded-full text-white font-bold text-[9.5px] flex items-center justify-center shrink-0 border border-background dark:border-zinc-900",
                  isUserReaction 
                    ? "bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950" 
                    : "bg-sky-500"
                )}>
                  {isUserReaction ? "Y" : partnerInitial}
                </span>
              </div>
            );
          })()}`;

if (content.includes(targetReactions)) {
  content = content.replace(targetReactions, replacementReactions);
  console.log("Reaction pills positioning updated!");
} else {
  console.error("Target reactions block not matched!");
}

// 3. Update timestamp positioning to bottom-[7px] and right-[12px] when reaction is present
const targetTimestamp = `          {/* Timestamp on the opposite corner of reactions */}
          {(!message.isSticker && !isEmojiOnly) && (() => {
            const timePosition = "right-[10px]";
            return (
              <div 
                className={cn(
                  "absolute bottom-[2.5px] flex items-center gap-1 z-20 select-none pointer-events-none",
                  timePosition
                )}
              >`;

const replacementTimestamp = `          {/* Timestamp on the opposite corner of reactions */}
          {(!message.isSticker && !isEmojiOnly) && (() => {
            const hasReaction = !!(message.reaction || message.aiReaction);
            const timePosition = hasReaction ? "right-[12px]" : "right-[10px]";
            const bottomOffset = hasReaction ? "bottom-[7px]" : "bottom-[2.5px]";
            return (
              <div 
                className={cn(
                  "absolute flex items-center gap-1 z-20 select-none pointer-events-none",
                  bottomOffset,
                  timePosition
                )}
              >`;

if (content.includes(targetTimestamp)) {
  content = content.replace(targetTimestamp, replacementTimestamp);
  console.log("Timestamp positioning updated!");
} else {
  console.error("Target timestamp block not matched!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx reaction placement in-bubble complete!");
