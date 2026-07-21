const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Add Clock to lucide-react imports
const targetImports = `import { DownloadIcon, Reply, Play, Pause, Loader2, Smile, Trash2, Check, CheckCheck, Pencil, Copy, Share2, Pin } from "lucide-react";`;
const replacementImports = `import { DownloadIcon, Reply, Play, Pause, Loader2, Smile, Trash2, Check, CheckCheck, Pencil, Copy, Share2, Pin, Clock } from "lucide-react";`;

if (content.includes(targetImports)) {
  content = content.replace(targetImports, replacementImports);
  console.log("Clock icon imported!");
} else {
  console.error("Target imports not found!");
}

// 2. Add sessionToken to ChatMessageProps interface
const targetProps = `  onToggleSelect?: (id: string) => void;
}`;

const replacementProps = `  onToggleSelect?: (id: string) => void;
  sessionToken?: string | null;
}`;

if (content.includes(targetProps)) {
  content = content.replace(targetProps, replacementProps);
  console.log("sessionToken added to ChatMessageProps!");
} else {
  console.error("Target ChatMessageProps interface end not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Props and icon imports fix complete!");
