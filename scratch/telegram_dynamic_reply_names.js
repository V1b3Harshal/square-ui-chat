const fs = require('fs');

const pathMsg = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
const pathView = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';

// 1. Update ReplyTo interface in chat-message.tsx
let msgContent = fs.readFileSync(pathMsg, 'utf8').replace(/\r\n/g, '\n');
const targetMsgInterface = `interface ReplyTo {
  id: string;
  content: string;
  sender: "user" | "ai";
}`;
const replacementMsgInterface = `interface ReplyTo {
  id: string;
  content: string;
  sender: "user" | "ai";
  senderName?: string;
}`;

if (msgContent.includes(targetMsgInterface)) {
  msgContent = msgContent.replace(targetMsgInterface, replacementMsgInterface);
  console.log("chat-message.tsx interface updated!");
}

// 2. Update ReplyTo name rendering inside bubble in chat-message.tsx
const targetMsgNameRender = `            <span className={cn("font-bold text-[10px] block uppercase tracking-wider",
              message.replyTo.sender === "user"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-sky-600 dark:text-sky-400"
            )}>
              {message.replyTo.sender === "user" ? "You" : "Hprime"}
            </span>`;

const replacementMsgNameRender = `            <span className={cn("font-bold text-[10px] block uppercase tracking-wider",
              message.replyTo.sender === "user"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-sky-600 dark:text-sky-400"
            )}>
              {message.replyTo.senderName || (message.replyTo.sender === "user" ? "You" : "Hprime")}
            </span>`;

if (msgContent.includes(targetMsgNameRender)) {
  msgContent = msgContent.replace(targetMsgNameRender, replacementMsgNameRender);
  console.log("chat-message.tsx name render updated!");
}

fs.writeFileSync(pathMsg, msgContent.replace(/\n/g, '\r\n'), 'utf8');

// 3. Update ReplyTo interface in chat-conversation-view.tsx
let viewContent = fs.readFileSync(pathView, 'utf8').replace(/\r\n/g, '\n');

if (viewContent.includes(targetMsgInterface)) {
  viewContent = viewContent.replace(targetMsgInterface, replacementMsgInterface);
  console.log("chat-conversation-view.tsx interface updated!");
}

// 4. Update handleReply to dynamically resolve senderName
const targetHandleReply = `  const handleReply = (msg: Message) => {
    setReplyingTo({
      id: msg.id,
      content: msg.content || (msg.imageUrl ? "[Image]" : ""),
      sender: msg.sender,
    });
    textareaRef.current?.focus();
  };`;

const replacementHandleReply = `  const handleReply = (msg: Message) => {
    setReplyingTo({
      id: msg.id,
      content: msg.content || (msg.imageUrl ? "[Photo]" : (msg.audioUrl ? "[Voice Note]" : "")),
      sender: msg.sender,
      senderName: msg.sender === "user" ? "You" : recipient.name,
    });
    textareaRef.current?.focus();
  };`;

if (viewContent.includes(targetHandleReply)) {
  viewContent = viewContent.replace(targetHandleReply, replacementHandleReply);
  console.log("chat-conversation-view.tsx handleReply updated!");
}

// 5. Update input area reply preview name render in chat-conversation-view.tsx
const targetViewNameRender = `                <span className="text-xs font-semibold text-primary">
                  {replyingTo.sender === "user" ? "You" : "Hprime AI"}
                </span>`;

const replacementViewNameRender = `                <span className="text-xs font-semibold text-primary">
                  {replyingTo.senderName || (replyingTo.sender === "user" ? "You" : "Hprime AI")}
                </span>`;

if (viewContent.includes(targetViewNameRender)) {
  viewContent = viewContent.replace(targetViewNameRender, replacementViewNameRender);
  console.log("chat-conversation-view.tsx preview name render updated!");
} else {
  console.error("Target view name render not matched!");
}

fs.writeFileSync(pathView, viewContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram dynamic reply name patch complete!");
