const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Add to ChatConversationViewProps
const targetProps = `  onSend: (content: string, replyTo?: ReplyTo) => void;
  onSendSticker?: (fileId: string, rawUrl: string, replyTo?: ReplyTo) => void;
  onVoiceSend?: (audioBase64: string, mimeType: string, replyTo?: ReplyTo) => void;`;

const replacementProps = `  onSend: (content: string, replyTo?: ReplyTo) => void;
  onSendSticker?: (fileId: string, rawUrl: string, replyTo?: ReplyTo) => void;
  onVoiceSend?: (audioBase64: string, mimeType: string, replyTo?: ReplyTo) => void;
  onSendMedia?: (base64Data: string, type: "image" | "video_note", caption?: string, viewOnce?: boolean, replyTo?: ReplyTo) => void;`;

if (content.includes(targetProps)) {
  content = content.replace(targetProps, replacementProps);
  console.log("onSendMedia added to ChatConversationViewProps!");
} else {
  console.error("Target props block not found!");
}

// 2. Add to destructuring list
const targetDestruct = `  onSend,
  onSendSticker,
  onVoiceSend,`;

const replacementDestruct = `  onSend,
  onSendSticker,
  onVoiceSend,
  onSendMedia,`;

if (content.includes(targetDestruct)) {
  content = content.replace(targetDestruct, replacementDestruct);
  console.log("onSendMedia added to destructuring list!");
} else {
  console.error("Target destructuring block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("ChatConversationView prop mapping complete!");
