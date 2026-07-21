const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Target the content span inside the reply preview button
const targetBlock = `              <span className={cn("line-clamp-1 text-[14px] mt-0.5 leading-tight opacity-75 font-normal",
                isUser ? "text-chat-sent-fg" : "text-chat-received-fg"
              )}>
                {message.replyTo.content || "[Media]"}
              </span>`;

const replacementBlock = `              {(() => {
                const rawContent = message.replyTo.content || "[Media]";
                const cleanContent = rawContent.replace(/\\n/g, " ");
                const truncatedContent = cleanContent.length > 42 
                  ? cleanContent.slice(0, 39) + "..." 
                  : cleanContent;
                return (
                  <span className={cn("line-clamp-1 truncate text-[14px] mt-0.5 leading-tight opacity-75 font-normal block",
                    isUser ? "text-chat-sent-fg" : "text-chat-received-fg"
                  )}>
                    {truncatedContent}
                  </span>
                );
              })()}`;

if (content.includes(targetBlock)) {
  content = content.replace(targetBlock, replacementBlock);
  console.log("Reply content truncation logic applied!");
} else {
  console.error("Target block not matched!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx reply truncation complete!");
