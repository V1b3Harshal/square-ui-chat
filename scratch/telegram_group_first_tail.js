const fs = require('fs');

const pathMsg = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
const pathView = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';

// 1. Update interface and parameters in chat-message.tsx
let msgContent = fs.readFileSync(pathMsg, 'utf8').replace(/\r\n/g, '\n');

const targetProps = `interface ChatMessageProps {
  message: Message; isCovered?: boolean;
  isGroupLast?: boolean;
  partnerInitial?: string;`;

const replacementProps = `interface ChatMessageProps {
  message: Message; isCovered?: boolean;
  isGroupLast?: boolean;
  isGroupFirst?: boolean;
  partnerInitial?: string;`;

if (msgContent.includes(targetProps)) {
  msgContent = msgContent.replace(targetProps, replacementProps);
  console.log("chat-message.tsx interface updated!");
} else {
  console.error("Target interface not found in chat-message.tsx");
}

const targetDestruct = `export function ChatMessage({ 
  message, 
  isCovered = false, 
  isGroupLast = true,
  partnerInitial = "P",`;

const replacementDestruct = `export function ChatMessage({ 
  message, 
  isCovered = false, 
  isGroupLast = true,
  isGroupFirst = true,
  partnerInitial = "P",`;

if (msgContent.includes(targetDestruct)) {
  msgContent = msgContent.replace(targetDestruct, replacementDestruct);
  console.log("chat-message.tsx parameters updated!");
} else {
  console.error("Target destructuring block not found in chat-message.tsx");
}

// 3. Update corners styling in chat-message.tsx
const targetCorners = `                  isUser
                    ? (isGroupLast ? "rounded-br-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]" : "rounded-2xl shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]")
                    : (isGroupLast ? "rounded-bl-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]" : "rounded-2xl shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]"),`;

const replacementCorners = `                  isUser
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

if (msgContent.includes(targetCorners)) {
  msgContent = msgContent.replace(targetCorners, replacementCorners);
  console.log("chat-message.tsx corner tail classes updated!");
} else {
  console.error("Target corners block not found in chat-message.tsx");
}

fs.writeFileSync(pathMsg, msgContent.replace(/\n/g, '\r\n'), 'utf8');

// 4. Update chat-conversation-view.tsx to pass isGroupFirst
let viewContent = fs.readFileSync(pathView, 'utf8').replace(/\r\n/g, '\n');

const targetMapper = `                  const isNextSameSender = index < filtered.length - 1 && filtered[index + 1].sender === msg.sender;
                  const isPrevSameSender = index > 0 && filtered[index - 1].sender === msg.sender;
                  const isGroupLast = !isNextSameSender;`;

const replacementMapper = `                  const isNextSameSender = index < filtered.length - 1 && filtered[index + 1].sender === msg.sender;
                  const isPrevSameSender = index > 0 && filtered[index - 1].sender === msg.sender;
                  const isGroupLast = !isNextSameSender;
                  const isGroupFirst = !isPrevSameSender;`;

if (viewContent.includes(targetMapper)) {
  viewContent = viewContent.replace(targetMapper, replacementMapper);
  console.log("chat-conversation-view.tsx helper variables updated!");
} else {
  console.error("Target mapper block not found in chat-conversation-view.tsx");
}

const targetChatMessageCall = `                      <ChatMessage
                        message={msg}
                        isCovered={privacyMode && index < messages.length - 1}
                        isGroupLast={isGroupLast}
                        partnerInitial={recipient.name.slice(0, 1).toUpperCase()}
                        onReply={handleReply}`;

const replacementChatMessageCall = `                      <ChatMessage
                        message={msg}
                        isCovered={privacyMode && index < messages.length - 1}
                        isGroupLast={isGroupLast}
                        isGroupFirst={isGroupFirst}
                        partnerInitial={recipient.name.slice(0, 1).toUpperCase()}
                        onReply={handleReply}`;

if (viewContent.includes(targetChatMessageCall)) {
  viewContent = viewContent.replace(targetChatMessageCall, replacementChatMessageCall);
  console.log("chat-conversation-view.tsx ChatMessage call updated!");
} else {
  console.error("Target ChatMessage call not found in chat-conversation-view.tsx");
}

fs.writeFileSync(pathView, viewContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram group first tail support complete!");
