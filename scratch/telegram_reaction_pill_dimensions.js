const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Replace the reaction pill blocks with updated dimensions (h-26px, avatars 18px, bottom -13px)
const targetBlock = `          {/* Circular/Overlapping Reaction Badges (Telegram-style pills) */}
          {(message.reaction || message.aiReaction) && (() => {
            const hasBoth = message.reaction && message.aiReaction;
            const badgePosition = "left-[8px]";

            if (hasBoth) {
              return (
                <div
                  className={cn(
                    "absolute bottom-[-10px] z-30 h-[21px] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.1)] flex items-center gap-1 px-1.5 py-0.5 select-none animate-in zoom-in-75 duration-150 border border-black/[0.04] dark:border-white/[0.04]",
                    userReactionBgClass,
                    badgePosition
                  )}
                >
                  <span className="text-[12px] leading-none select-none">{message.aiReaction} {message.reaction}</span>
                  <div className="flex -space-x-1 items-center shrink-0">
                    <span className="size-[12px] rounded-full bg-sky-500 text-white font-bold text-[7px] flex items-center justify-center shrink-0 border border-background">{partnerInitial}</span>
                    <span className="size-[12px] rounded-full bg-emerald-600 dark:bg-emerald-400 text-white dark:text-zinc-950 font-bold text-[7px] flex items-center justify-center shrink-0 border border-background">Y</span>
                  </div>
                </div>
              );
            }

            const isUserReaction = !!message.reaction;
            const singleReaction = message.reaction || message.aiReaction;
            return (
              <div
                className={cn(
                  "absolute bottom-[-10px] z-30 h-[21px] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.1)] flex items-center gap-1.5 px-1.5 py-0.5 select-none animate-in zoom-in-75 duration-150 border border-black/[0.04] dark:border-white/[0.04]",
                  isUserReaction ? userReactionBgClass : partnerReactionBgClass,
                  badgePosition
                )}
              >
                <span className="text-[12px] leading-none select-none">{singleReaction}</span>
                <span className={cn(
                  "size-[12px] rounded-full text-white font-bold text-[7.5px] flex items-center justify-center shrink-0",
                  isUserReaction 
                    ? "bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950" 
                    : "bg-sky-500"
                )}>
                  {isUserReaction ? "Y" : partnerInitial}
                </span>
              </div>
            );
          })()}`;

const replacementBlock = `          {/* Circular/Overlapping Reaction Badges (Telegram-style pills) */}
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

if (content.includes(targetBlock)) {
  content = content.replace(targetBlock, replacementBlock);
  console.log("Reaction pill dimensions updated!");
} else {
  console.error("Target reactions block not matched!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx reaction pill size overhaul complete!");
