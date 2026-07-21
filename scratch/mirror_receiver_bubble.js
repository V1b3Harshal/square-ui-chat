const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Update text rendering paragraph with conditional pl- padding and isUser check for trailing spacer
const targetParagraph = `                <div className="flex flex-col gap-1">
                  <p className="text-[15px] leading-[1.45] font-normal whitespace-pre-wrap break-words relative">
                    {displayText}
                    {/* Inline-block spacer at the end of the text to reserve space for the absolute timestamp and ticks */}
                    <span 
                      className="inline-block align-middle select-none pointer-events-none" 
                      style={{ 
                        width: isUser 
                          ? (message.isEdited ? "68px" : "44px") 
                          : (message.isEdited ? "56px" : "32px"),
                        height: "1px"
                      }} 
                    />
                  </p>`;

const replacementParagraph = `                <div className="flex flex-col gap-1">
                  <p 
                    className={cn(
                      "text-[15px] leading-[1.45] font-normal whitespace-pre-wrap break-words relative",
                      !isUser && (message.isEdited ? "pl-[52px]" : "pl-[34px]")
                    )}
                  >
                    {displayText}
                    {/* Inline-block spacer at the end of the text ONLY for outgoing messages (since timestamp is right-aligned) */}
                    {isUser && (
                      <span 
                        className="inline-block align-middle select-none pointer-events-none" 
                        style={{ 
                          width: message.isEdited ? "68px" : "44px",
                          height: "1px"
                        }} 
                      />
                    )}
                  </p>`;

if (content.includes(targetParagraph)) {
  content = content.replace(targetParagraph, replacementParagraph);
  console.log("Paragraph component updated with mirrored offsets!");
} else {
  console.error("Target paragraph block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx receiver alignment patch finished!");
