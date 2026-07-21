const fs = require('fs');

const pathMsg = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
const pathView = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';

// 1. Update ChatMessageProps in chat-message.tsx to add partnerInitial
let msgContent = fs.readFileSync(pathMsg, 'utf8').replace(/\r\n/g, '\n');
const targetProps = `interface ChatMessageProps {
  message: Message; isCovered?: boolean;
  isGroupLast?: boolean;`;
const replacementProps = `interface ChatMessageProps {
  message: Message; isCovered?: boolean;
  isGroupLast?: boolean;
  partnerInitial?: string;`;

if (msgContent.includes(targetProps)) {
  msgContent = msgContent.replace(targetProps, replacementProps);
  console.log("chat-message.tsx interface updated!");
} else {
  console.error("Target interface not found in chat-message.tsx");
}

// 2. Add partnerInitial to ChatMessage parameters destructuring
const targetDestruct = `export function ChatMessage({ 
  message, 
  isCovered = false, 
  isGroupLast = true,`;

const replacementDestruct = `export function ChatMessage({ 
  message, 
  isCovered = false, 
  isGroupLast = true,
  partnerInitial = "P",`;

if (msgContent.includes(targetDestruct)) {
  msgContent = msgContent.replace(targetDestruct, replacementDestruct);
  console.log("chat-message.tsx destructuring updated!");
} else {
  console.error("Target destructuring block not found in chat-message.tsx");
}

// 3. Replace the entire overlapping and single reaction rendering blocks
const targetReactionRender = `          {/* Circular/Overlapping Reaction Badges */}
          {(message.reaction || message.aiReaction) && (() => {
            const hasBoth = message.reaction && message.aiReaction;
            const badgePosition = "left-[8px]";

            if (hasBoth) {
              return (
                <div
                  className={cn(
                    "absolute bottom-[-10px] z-30 flex items-center select-none animate-in zoom-in-75 duration-150",
                    badgePosition
                  )}
                >
                  {/* First circle (Partner/Admin reaction) - Neutral shade */}
                  <div className={cn("size-[22px] rounded-full shadow-sm flex items-center justify-center z-10 select-none", partnerReactionBgClass)}>
                    <span className="text-[13px] leading-none">{message.aiReaction}</span>
                  </div>
                  {/* Second circle (User reaction) - Soft green tinted shade */}
                  <div className={cn("size-[22px] rounded-full shadow-sm flex items-center justify-center -ml-1.5 z-20 select-none", userReactionBgClass)}>
                    <span className="text-[13px] leading-none">{message.reaction}</span>
                  </div>
                </div>
              );
            }

            const isUserReaction = !!message.reaction;
            const singleReaction = message.reaction || message.aiReaction;
            return (
              <div
                className={cn(
                  "absolute bottom-[-10px] z-30 size-[22px] rounded-full shadow-sm flex items-center justify-center select-none animate-in zoom-in-75 duration-150",
                  isUserReaction 
                    ? userReactionBgClass 
                    : partnerReactionBgClass,
                  badgePosition
                )}
              >
                <span className="text-[13px] leading-none">{singleReaction}</span>
              </div>
            );
          })()}`;

const replacementReactionRender = `          {/* Circular/Overlapping Reaction Badges (Telegram-style pills) */}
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

if (msgContent.includes(targetReactionRender)) {
  msgContent = msgContent.replace(targetReactionRender, replacementReactionRender);
  console.log("chat-message.tsx reactions block updated!");
} else {
  console.error("Target reactions block not found in chat-message.tsx");
}

fs.writeFileSync(pathMsg, msgContent.replace(/\n/g, '\r\n'), 'utf8');

// 4. Update chat-conversation-view.tsx message mapper to pass partnerInitial
let viewContent = fs.readFileSync(pathView, 'utf8').replace(/\r\n/g, '\n');

const targetMapperCall = `                      <ChatMessage
                        message={msg}
                        isCovered={privacyMode && index < messages.length - 1}
                        isGroupLast={isGroupLast}
                        onReply={handleReply}`;

const replacementMapperCall = `                      <ChatMessage
                        message={msg}
                        isCovered={privacyMode && index < messages.length - 1}
                        isGroupLast={isGroupLast}
                        partnerInitial={recipient.name.slice(0, 1).toUpperCase()}
                        onReply={handleReply}`;

if (viewContent.includes(targetMapperCall)) {
  viewContent = viewContent.replace(targetMapperCall, replacementMapperCall);
  console.log("chat-conversation-view.tsx mapper call updated!");
} else {
  console.error("Target ChatMessage call not found in chat-conversation-view.tsx");
}

fs.writeFileSync(pathView, viewContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram reaction pill overhaul complete!");
