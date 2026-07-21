const fs = require('fs');

const pathMain = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-main.tsx';
const pathMsg = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
const pathView = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';

// 1. Add recipient to mapDbMessage dependency array in chat-main.tsx
let mainContent = fs.readFileSync(pathMain, 'utf8').replace(/\r\n/g, '\n');
const targetDeps = `  }, [currentUser.id, shadowUserId]);`;
const replacementDeps = `  }, [currentUser.id, shadowUserId, recipient]);`;

if (mainContent.includes(targetDeps)) {
  mainContent = mainContent.replace(targetDeps, replacementDeps);
  console.log("chat-main.tsx dependency array updated!");
} else {
  console.error("Target dependencies not matched in chat-main.tsx!");
}
fs.writeFileSync(pathMain, mainContent.replace(/\n/g, '\r\n'), 'utf8');

// 2. Add partnerName to ChatMessageProps in chat-message.tsx
let msgContent = fs.readFileSync(pathMsg, 'utf8').replace(/\r\n/g, '\n');

const targetProps = `interface ChatMessageProps {
  message: Message; isCovered?: boolean;
  isGroupLast?: boolean;
  isGroupFirst?: boolean;
  partnerInitial?: string;`;

const replacementProps = `interface ChatMessageProps {
  message: Message; isCovered?: boolean;
  isGroupLast?: boolean;
  isGroupFirst?: boolean;
  partnerInitial?: string;
  partnerName?: string;`;

if (msgContent.includes(targetProps)) {
  msgContent = msgContent.replace(targetProps, replacementProps);
  console.log("chat-message.tsx interface updated!");
} else {
  console.error("Target interface not matched in chat-message.tsx!");
}

const targetDestruct = `export function ChatMessage({ 
  message, 
  isCovered = false, 
  isGroupLast = true,
  isGroupFirst = true,
  partnerInitial = "P",`;

const replacementDestruct = `export function ChatMessage({ 
  message, 
  isCovered = false, 
  isGroupLast = true,
  isGroupFirst = true,
  partnerInitial = "P",
  partnerName = "Partner",`;

if (msgContent.includes(targetDestruct)) {
  msgContent = msgContent.replace(targetDestruct, replacementDestruct);
  console.log("chat-message.tsx parameters updated!");
} else {
  console.error("Target destructuring not matched in chat-message.tsx!");
}

// 3. Update the reply name display in chat-message.tsx to fall back to partnerName
const targetNameRender = `              <span className={cn("font-bold text-[13px] block",
                message.replyTo.sender === "user"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-sky-600 dark:text-sky-400"
              )}>
                {message.replyTo.senderName || (message.replyTo.sender === "user" ? "You" : "Hprime")}
              </span>`;

const replacementNameRender = `              <span className={cn("font-bold text-[13px] block",
                message.replyTo.sender === "user"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-sky-600 dark:text-sky-400"
              )}>
                {message.replyTo.senderName && message.replyTo.senderName !== "Partner"
                  ? message.replyTo.senderName
                  : (message.replyTo.sender === "user" ? "You" : partnerName)}
              </span>`;

if (msgContent.includes(targetNameRender)) {
  msgContent = msgContent.replace(targetNameRender, replacementNameRender);
  console.log("chat-message.tsx name render block updated!");
} else {
  console.error("Target name render not matched in chat-message.tsx!");
}
fs.writeFileSync(pathMsg, msgContent.replace(/\n/g, '\r\n'), 'utf8');

// 4. Pass partnerName in chat-conversation-view.tsx
let viewContent = fs.readFileSync(pathView, 'utf8').replace(/\r\n/g, '\n');

const targetCall = `                      <ChatMessage
                        message={msg}
                        isCovered={privacyMode && index < messages.length - 1}
                        isGroupLast={isGroupLast}
                        isGroupFirst={isGroupFirst}
                        partnerInitial={recipient.name.slice(0, 1).toUpperCase()}
                        onReply={handleReply}`;

const replacementCall = `                      <ChatMessage
                        message={msg}
                        isCovered={privacyMode && index < messages.length - 1}
                        isGroupLast={isGroupLast}
                        isGroupFirst={isGroupFirst}
                        partnerInitial={recipient.name.slice(0, 1).toUpperCase()}
                        partnerName={recipient.name}
                        onReply={handleReply}`;

if (viewContent.includes(targetCall)) {
  viewContent = viewContent.replace(targetCall, replacementCall);
  console.log("chat-conversation-view.tsx ChatMessage call updated!");
} else {
  console.error("Target ChatMessage call not matched in chat-conversation-view.tsx!");
}
fs.writeFileSync(pathView, viewContent.replace(/\n/g, '\r\n'), 'utf8');

console.log("Telegram partner name resolution fix complete!");
