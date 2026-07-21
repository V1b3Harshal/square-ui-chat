const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-main.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const targetMap = `      isRead: dbMsg.is_read,
      isEdited: dbMsg.is_edited,
      replyTo: replyToVal
    };`;

const replacementMap = `      isRead: dbMsg.is_read,
      isEdited: dbMsg.is_edited,
      replyTo: replyToVal,
      payload: dbMsg.payload
    };`;

if (content.includes(targetMap)) {
  content = content.replace(targetMap, replacementMap);
  console.log("mapDbMessage updated to include payload!");
} else {
  console.error("targetMap not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-main.tsx mapDbMessage update done!");
