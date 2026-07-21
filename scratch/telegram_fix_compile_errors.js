const fs = require('fs');

// 1. Fix handleVideoClick parameter type in components/chat/video-note-recorder.tsx
const pathRecorder = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/video-note-recorder.tsx';
if (fs.existsSync(pathRecorder)) {
  let content = fs.readFileSync(pathRecorder, 'utf8').replace(/\r\n/g, '\n');
  const targetType = 'const handleVideoClick = (e: React.MouseEvent<HTMLVideoElement>) => {';
  const replacementType = 'const handleVideoClick = (e: React.MouseEvent<HTMLDivElement>) => {';
  if (content.includes(targetType)) {
    content = content.replace(targetType, replacementType);
    fs.writeFileSync(pathRecorder, content.replace(/\n/g, '\r\n'), 'utf8');
    console.log("video-note-recorder.tsx event type fixed!");
  } else {
    console.error("targetType in video-note-recorder.tsx not found!");
  }
}

// 2. Fix countdown callback type in components/chat/chat-message.tsx
const pathMessage = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
if (fs.existsSync(pathMessage)) {
  let content = fs.readFileSync(pathMessage, 'utf8').replace(/\r\n/g, '\n');
  const targetS = '          setSeconds(s => {';
  const replacementS = '          setSeconds((s: number) => {';
  if (content.includes(targetS)) {
    content = content.replace(targetS, replacementS);
    fs.writeFileSync(pathMessage, content.replace(/\n/g, '\r\n'), 'utf8');
    console.log("chat-message.tsx countdown type fixed!");
  } else {
    console.error("targetS in chat-message.tsx not found!");
  }
}

// 3. Add payload to Message interfaces
const files = [
  'components/chat/chat-conversation-view.tsx',
  'components/chat/chat-main.tsx',
  'components/chat/chat-message.tsx',
  'components/chat/chat-right-panel.tsx',
  'mock-data/chats.ts'
];

files.forEach(file => {
  const fullPath = `c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/${file}`;
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf8').replace(/\r\n/g, '\n');
    
    // Find "interface Message {" and insert "  payload?: any;"
    const targetInterface = 'interface Message {';
    const replacementInterface = 'interface Message {\n  payload?: any;';
    
    const targetExportInterface = 'export interface Message {';
    const replacementExportInterface = 'export interface Message {\n  payload?: any;';
    
    let updated = false;
    if (content.includes(targetInterface)) {
      content = content.replace(targetInterface, replacementInterface);
      updated = true;
    } else if (content.includes(targetExportInterface)) {
      content = content.replace(targetExportInterface, replacementExportInterface);
      updated = true;
    }
    
    if (updated) {
      fs.writeFileSync(fullPath, content.replace(/\n/g, '\r\n'), 'utf8');
      console.log(`Added payload field to Message interface in: ${file}`);
    } else {
      console.error(`Interface Message not found in: ${file}`);
    }
  }
});

console.log("Compile error fixes applied!");
