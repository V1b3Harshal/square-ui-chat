const fs = require('fs');

const pathMsg = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
const pathView = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';

// 1. Modify bubble corners styling in chat-message.tsx
let msgContent = fs.readFileSync(pathMsg, 'utf8').replace(/\r\n/g, '\n');

const targetCorners = `                  isUser
                    ? (isGroupLast 
                        ? "rounded-br-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]" 
                        : (isGroupFirst 
                            ? "rounded-tr-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]" 
                            : "rounded-2xl shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]"))
                    : (isGroupLast 
                        ? "rounded-bl-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]" 
                        : (isGroupFirst 
                            ? "rounded-tl-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]" 
                            : "rounded-2xl shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]")),`;

const replacementCorners = `                  isUser
                    ? (isGroupLast 
                        ? "rounded-l-2xl rounded-tr-md rounded-br-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]" 
                        : (isGroupFirst 
                            ? "rounded-l-2xl rounded-tr-none rounded-br-md shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]" 
                            : "rounded-l-2xl rounded-r-md shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]"))
                    : (isGroupLast 
                        ? "rounded-r-2xl rounded-tl-md rounded-bl-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]" 
                        : (isGroupFirst 
                            ? "rounded-r-2xl rounded-tl-none rounded-bl-md shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]" 
                            : "rounded-r-2xl rounded-l-md shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]")),`;

if (msgContent.includes(targetCorners)) {
  msgContent = msgContent.replace(targetCorners, replacementCorners);
  console.log("chat-message.tsx tail-side flatness classes updated!");
} else {
  console.error("Target corners block not found in chat-message.tsx!");
}

fs.writeFileSync(pathMsg, msgContent.replace(/\n/g, '\r\n'), 'utf8');

// 2. Modify group spacing in chat-conversation-view.tsx
let viewContent = fs.readFileSync(pathView, 'utf8').replace(/\r\n/g, '\n');

const targetSpacing = `                      className={cn(
                        "transition-all duration-300",
                        isPrevSameSender ? "mt-[2.5px]" : "mt-[8px]"
                      )}`;

const replacementSpacing = `                      className={cn(
                        "transition-all duration-300",
                        isPrevSameSender ? "mt-[2px]" : "mt-[6px]"
                      )}`;

if (viewContent.includes(targetSpacing)) {
  viewContent = viewContent.replace(targetSpacing, replacementSpacing);
  console.log("chat-conversation-view.tsx spacing margins compacted!");
} else {
  console.error("Target spacing block not matched in chat-conversation-view.tsx!");
}

fs.writeFileSync(pathView, viewContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram outer edge flatness and spacing tweaks complete!");
