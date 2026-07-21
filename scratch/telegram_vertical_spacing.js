const fs = require('fs');

const pathMsg = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
const pathView = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';

// 1. Tweak padding bottom in chat-message.tsx to pb-[6px] (6px) when no reactions
let msgContent = fs.readFileSync(pathMsg, 'utf8').replace(/\r\n/g, '\n');

const targetPadding = `                  "pt-1.5 px-3",
                  (message.reaction || message.aiReaction) ? "pb-[36px]" : "pb-[18px]",`;

const replacementPadding = `                  "pt-[6px] px-3",
                  (message.reaction || message.aiReaction) ? "pb-[36px]" : "pb-[6px]",`;

if (msgContent.includes(targetPadding)) {
  msgContent = msgContent.replace(targetPadding, replacementPadding);
  console.log("chat-message.tsx bottom padding reduced to pb-[6px]!");
} else {
  console.error("Target padding block not matched in chat-message.tsx!");
}

fs.writeFileSync(pathMsg, msgContent.replace(/\n/g, '\r\n'), 'utf8');

// 2. Reduce margins in chat-conversation-view.tsx
let viewContent = fs.readFileSync(pathView, 'utf8').replace(/\r\n/g, '\n');

const targetSpacing = `                      className={cn(
                        "transition-all duration-300",
                        isPrevSameSender ? "mt-1" : "mt-3"
                      )}`;

const replacementSpacing = `                      className={cn(
                        "transition-all duration-300",
                        isPrevSameSender ? "mt-[2.5px]" : "mt-[8px]"
                      )}`;

if (viewContent.includes(targetSpacing)) {
  viewContent = viewContent.replace(targetSpacing, replacementSpacing);
  console.log("chat-conversation-view.tsx margins compacted!");
} else {
  console.error("Target spacing block not matched in chat-conversation-view.tsx!");
}

fs.writeFileSync(pathView, viewContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram vertical spacing overhaul complete!");
