const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Add the useEffect height synchronizer
const targetHookLoc = `  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);`;

const replacementHook = `  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Synchronize textarea height automatically based on message contents (Telegram way)
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      // Compute the exact scroll height to fit the text perfectly, minimum 36px to match standard pill row height
      textareaRef.current.style.height = \`\${Math.max(textareaRef.current.scrollHeight, 36)}px\`;
      // Cap height to max 120px
      if (textareaRef.current.scrollHeight > 120) {
        textareaRef.current.style.height = "120px";
      }
    }
  }, [message]);`;

if (content.includes(targetHookLoc)) {
  content = content.replace(targetHookLoc, replacementHook);
  console.log("Auto-height useEffect hook added!");
} else {
  console.error("Target hook location not found!");
}

// 2. Modify the textarea element configuration
const targetTextarea = `                  <textarea
                    ref={textareaRef}
                    placeholder={isSpamLocked ? "⚠️ Sending disabled. Stop spamming!" : "Message"}
                    value={message}
                    disabled={isSpamLocked}
                    onFocus={() => {
                      setShowStickerMenu(false);
                    }}
                    onChange={(e) => {
                      onMessageChange(e.target.value);
                      saveDraft(e.target.value);
                      if (showStickerMenu) setShowStickerMenu(false);
                      e.target.style.height = "auto";
                      e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
                    }}
                    className="min-h-[36px] max-h-[120px] resize-none border-0 bg-transparent px-2.5 py-1.5 text-[15px] placeholder:text-muted-foreground/45 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none focus:ring-0 w-full overflow-y-auto no-scrollbar"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    onPaste={(e) => {
                      const items = e.clipboardData?.items;
                      if (items) {
                        for (let i = 0; i < items.length; i++) {
                          if (items[i].type.indexOf("image") !== -1) {
                            const file = items[i].getAsFile();
                            if (file) {
                              e.preventDefault();
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                if (event.target?.result && typeof event.target.result === "string") {
                                  if (onSendSticker) {
                                    onSendSticker("emoji_kitchen", event.target.result, replyingTo || undefined);
                                  }
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }
                        }
                      }
                    }}
                    style={{ height: "36px" }}
                  />`;

const replacementTextarea = `                  <textarea
                    ref={textareaRef}
                    rows={1}
                    placeholder={isSpamLocked ? "⚠️ Sending disabled. Stop spamming!" : "Message"}
                    value={message}
                    disabled={isSpamLocked}
                    onFocus={() => {
                      setShowStickerMenu(false);
                    }}
                    onChange={(e) => {
                      onMessageChange(e.target.value);
                      saveDraft(e.target.value);
                      if (showStickerMenu) setShowStickerMenu(false);
                    }}
                    className="min-h-[36px] max-h-[120px] resize-none border-0 bg-transparent px-2.5 py-1.5 text-[15px] placeholder:text-muted-foreground/45 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none focus:ring-0 w-full overflow-y-auto no-scrollbar"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    onPaste={(e) => {
                      const items = e.clipboardData?.items;
                      if (items) {
                        for (let i = 0; i < items.length; i++) {
                          if (items[i].type.indexOf("image") !== -1) {
                            const file = items[i].getAsFile();
                            if (file) {
                              e.preventDefault();
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                if (event.target?.result && typeof event.target.result === "string") {
                                  if (onSendSticker) {
                                    onSendSticker("emoji_kitchen", event.target.result, replyingTo || undefined);
                                  }
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }
                        }
                      }
                    }}
                  />`;

if (content.includes(targetTextarea)) {
  content = content.replace(targetTextarea, replacementTextarea);
  console.log("Textarea attributes and properties updated!");
} else {
  console.error("Target textarea element block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Textarea expansion logic fix complete!");
