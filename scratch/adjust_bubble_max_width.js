const fs = require('fs');

// 1. Modify components/chat/chat-message.tsx
const msgPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-message.tsx';
let msgContent = fs.readFileSync(msgPath, 'utf8').replace(/\r\n/g, '\n');

const targetMsg = '<div className="flex flex-col max-w-[85%] gap-1">';
const replacementMsg = '<div className="flex flex-col max-w-[72%] md:max-w-[65%] gap-1">';

if (msgContent.includes(targetMsg)) {
  msgContent = msgContent.replace(targetMsg, replacementMsg);
  fs.writeFileSync(msgPath, msgContent.replace(/\n/g, '\r\n'), 'utf8');
  console.log("chat-message.tsx max-width updated!");
} else {
  console.error("Target max-width in chat-message.tsx not found!");
}

// 2. Modify components/chat/chat-conversation-view.tsx
const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let viewContent = fs.readFileSync(viewPath, 'utf8').replace(/\r\n/g, '\n');

const targetSkel1 = '<div className="flex flex-col max-w-[85%] w-full gap-1">';
const replacementSkel1 = '<div className="flex flex-col max-w-[72%] md:max-w-[65%] w-full gap-1">';

const targetSkel2 = '<div className="flex flex-col max-w-[85%] w-full gap-1 items-end">';
const replacementSkel2 = '<div className="flex flex-col max-w-[72%] md:max-w-[65%] w-full gap-1 items-end">';

let replacedCount = 0;
while (viewContent.includes(targetSkel1)) {
  viewContent = viewContent.replace(targetSkel1, replacementSkel1);
  replacedCount++;
}
while (viewContent.includes(targetSkel2)) {
  viewContent = viewContent.replace(targetSkel2, replacementSkel2);
  replacedCount++;
}

if (replacedCount > 0) {
  fs.writeFileSync(viewPath, viewContent.replace(/\n/g, '\r\n'), 'utf8');
  console.log(`chat-conversation-view.tsx updated: ${replacedCount} skeletons modified!`);
} else {
  console.error("No skeleton wrappers replaced in chat-conversation-view.tsx!");
}
