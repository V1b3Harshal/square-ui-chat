const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/mock-data/chats.ts';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const targetStr = `export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}`;

const replacementStr = `export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  imageUrl?: string;
  audioUrl?: string;
  videoUrl?: string;
  type?: string;
  viewOnce?: boolean;
  isOpened?: boolean;
  isDeleted?: boolean;
  isAdminVisibleDeleted?: boolean;
  isAdminVisibleExpired?: boolean;
}`;

if (content.includes(targetStr)) {
  content = content.replace(targetStr, replacementStr);
  fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("mock-data/chats.ts Message interface updated!");
} else {
  console.error("Target string not found in mock-data/chats.ts!");
}
