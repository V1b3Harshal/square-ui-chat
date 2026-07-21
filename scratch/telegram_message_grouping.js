const fs = require('fs');

const pathMsg = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
const pathView = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';

// 1. Add isGroupLast to ChatMessageProps in chat-message.tsx
let msgContent = fs.readFileSync(pathMsg, 'utf8').replace(/\r\n/g, '\n');
const targetProps = `interface ChatMessageProps {
  message: Message; isCovered?: boolean;`;
const replacementProps = `interface ChatMessageProps {
  message: Message; isCovered?: boolean;
  isGroupLast?: boolean;`;

if (msgContent.includes(targetProps)) {
  msgContent = msgContent.replace(targetProps, replacementProps);
  console.log("chat-message.tsx interface updated!");
} else {
  console.error("Target interface not found in chat-message.tsx");
}

// 2. Add isGroupLast to ChatMessage parameters destructuring
const targetDestruct = `export function ChatMessage({
  message,
  isCovered = false,`;

const replacementDestruct = `export function ChatMessage({
  message,
  isCovered = false,
  isGroupLast = true,`;

if (msgContent.includes(targetDestruct)) {
  msgContent = msgContent.replace(targetDestruct, replacementDestruct);
  console.log("chat-message.tsx destructuring updated!");
} else {
  console.error("Target destructuring block not found in chat-message.tsx");
}

// 3. Update pointed corners tail conditional rendering based on isGroupLast
const targetCorners = `            isUser
              ? "rounded-br-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] hover:brightness-[0.98]"
              : "rounded-bl-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]",`;

const replacementCorners = `            isUser
              ? (isGroupLast ? "rounded-br-none" : "rounded-2xl")
              : (isGroupLast ? "rounded-bl-none" : "rounded-2xl"),
            "shadow-[0_1px_1px_rgba(0,0,0,0.12)] dark:shadow-[0_1.5px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] hover:brightness-[0.98]",`;

if (msgContent.includes(targetCorners)) {
  msgContent = msgContent.replace(targetCorners, replacementCorners);
  console.log("chat-message.tsx corners updated!");
} else {
  console.error("Target corners block not found in chat-message.tsx");
}

fs.writeFileSync(pathMsg, msgContent.replace(/\n/g, '\r\n'), 'utf8');

// 4. Update chat-conversation-view.tsx messages mapping loop with grouping variables
let viewContent = fs.readFileSync(pathView, 'utf8').replace(/\r\n/g, '\n');

const targetLoop = `                filtered.forEach((msg, index) => {
                  const date = new Date(msg.timestamp);
                  const dateStr = date.toLocaleDateString([], { month: "long", day: "numeric" });
                  
                  if (dateStr !== lastDateStr) {
                    lastDateStr = dateStr;
                    elements.push(
                      <div key={\`date-\${msg.id}\`} className="flex justify-center my-3 select-none pointer-events-none">
                        <span className="text-[11px] font-semibold bg-black/10 dark:bg-zinc-800/40 text-zinc-800 dark:text-zinc-200 px-3.5 py-0.5 rounded-full backdrop-blur-xs tracking-wide">
                          {dateStr}
                        </span>
                      </div>
                    );
                  }

                  elements.push(
                    <div
                      key={msg.id}
                      ref={(el) => setMessageRef(msg.id, el)}
                      className="transition-all duration-300"
                    >
                      <ChatMessage
                        message={msg}
                        isCovered={privacyMode && index < messages.length - 1}
                        onReply={handleReply}
                        onScrollToMessage={handleScrollToMessage}
                        onReaction={onReaction}
                        onExpire={onExpire}
                        onPinMessage={handlePinMessage}
                        onStickerClick={handleStickerClick}
                        onDeleteMessage={onDeleteMessage}
                        onEditInitiated={onEditInitiated}
                        onForwardInitiated={onForwardInitiated}
                        onSelectInitiated={onSelectInitiated}
                        isMultiSelectMode={isMultiSelectMode}
                        isSelected={selectedMessageIds?.has(msg.id)}
                        onToggleSelect={onToggleSelect}
                      />
                    </div>
                  );
                });`;

const replacementLoop = `                filtered.forEach((msg, index) => {
                  const date = new Date(msg.timestamp);
                  const dateStr = date.toLocaleDateString([], { month: "long", day: "numeric" });
                  
                  if (dateStr !== lastDateStr) {
                    lastDateStr = dateStr;
                    elements.push(
                      <div key={\`date-\${msg.id}\`} className="flex justify-center my-3 select-none pointer-events-none">
                        <span className="text-[11px] font-semibold bg-black/10 dark:bg-zinc-800/40 text-zinc-800 dark:text-zinc-200 px-3.5 py-0.5 rounded-full backdrop-blur-xs tracking-wide">
                          {dateStr}
                        </span>
                      </div>
                    );
                  }

                  const isNextSameSender = index < filtered.length - 1 && filtered[index + 1].sender === msg.sender;
                  const isPrevSameSender = index > 0 && filtered[index - 1].sender === msg.sender;
                  const isGroupLast = !isNextSameSender;

                  elements.push(
                    <div
                      key={msg.id}
                      ref={(el) => setMessageRef(msg.id, el)}
                      className={cn(
                        "transition-all duration-300",
                        isPrevSameSender ? "mt-1" : "mt-3"
                      )}
                    >
                      <ChatMessage
                        message={msg}
                        isCovered={privacyMode && index < messages.length - 1}
                        isGroupLast={isGroupLast}
                        onReply={handleReply}
                        onScrollToMessage={handleScrollToMessage}
                        onReaction={onReaction}
                        onExpire={onExpire}
                        onPinMessage={handlePinMessage}
                        onStickerClick={handleStickerClick}
                        onDeleteMessage={onDeleteMessage}
                        onEditInitiated={onEditInitiated}
                        onForwardInitiated={onForwardInitiated}
                        onSelectInitiated={onSelectInitiated}
                        isMultiSelectMode={isMultiSelectMode}
                        isSelected={selectedMessageIds?.has(msg.id)}
                        onToggleSelect={onToggleSelect}
                      />
                    </div>
                  );
                });`;

if (viewContent.includes(targetLoop)) {
  viewContent = viewContent.replace(targetLoop, replacementLoop);
  console.log("chat-conversation-view.tsx loop updated!");
} else {
  console.error("Target message mapper loop not found in chat-conversation-view.tsx");
}

fs.writeFileSync(pathView, viewContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram grouping spacing patch complete!");
