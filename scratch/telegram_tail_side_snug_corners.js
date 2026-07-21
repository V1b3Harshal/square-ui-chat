const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Replace corner rounding classes to use snug [5px] radius on outer tail sides
const targetCorners = `                  isUser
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

const replacementCorners = `                  isUser
                    ? (isGroupLast 
                        ? "rounded-l-2xl rounded-tr-[5px] rounded-br-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]" 
                        : (isGroupFirst 
                            ? "rounded-l-2xl rounded-tr-none rounded-br-[5px] shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]" 
                            : "rounded-l-2xl rounded-r-[5px] shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]"))
                    : (isGroupLast 
                        ? "rounded-r-2xl rounded-tl-[5px] rounded-bl-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]" 
                        : (isGroupFirst 
                            ? "rounded-r-2xl rounded-tl-none rounded-bl-[5px] shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]" 
                            : "rounded-r-2xl rounded-l-[5px] shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]")),`;

if (content.includes(targetCorners)) {
  content = content.replace(targetCorners, replacementCorners);
  console.log("chat-message.tsx tail-side corners updated to [5px]!");
} else {
  console.error("Target corners block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram tail-side snug corner overhaul complete!");
