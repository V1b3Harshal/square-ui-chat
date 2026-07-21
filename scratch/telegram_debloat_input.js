const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Target the text input + voice record wrapping blocks
const targetBlock = `              {/* Text Input + Image Preview */}
              <div className="flex-1 flex flex-col justify-center min-w-0 relative">
                {/* Voice recording console overlay */}
                {isRecording && (
                  <div className="flex items-center px-1 flex-1 animate-in fade-in duration-200">
                    {/* Cancel Recording (Trash) */}
                    <button
                      type="button"
                      onClick={cancelRecording}
                      onMouseDown={(e) => e.preventDefault()}
                      className="p-1 hover:bg-destructive/10 text-destructive rounded-full mr-2 transition-colors shrink-0"
                      title="Cancel recording"
                    >
                      <Trash2 className="size-4.5" />
                    </button>

                    {/* Recording pulse and info */}
                    <span className="inline-block size-2 rounded-full bg-red-500 animate-pulse mr-2 shrink-0" />
                    <span className="text-xs font-semibold text-red-500 uppercase tracking-wider mr-2 shrink-0 animate-pulse">Rec</span>
                    <span className="text-[13px] text-muted-foreground flex-1 truncate">Recording voice note…</span>
                    <span className="text-sm tabular-nums text-red-500 font-bold mr-2 shrink-0">
                      {\`\${Math.floor(recordingMs / 60000)}:\${String(Math.floor((recordingMs % 60000) / 1000)).padStart(2, "0")}\`}
                    </span>
                  </div>
                )}

                {/* Main Text Input & Image Preview (Retained in DOM via opacity/positioning during recording to prevent keyboard blurs!) */}
                <div className={cn("flex flex-col w-full transition-opacity duration-200", isRecording && "opacity-0 absolute pointer-events-none -z-50 h-0 overflow-hidden")}>
                  {imageUrl && (
                    <div className="px-2 pt-2 pb-1 relative">
                      <div className="relative inline-block">
                        <img src={imageUrl} alt="upload preview" className="h-14 rounded-md border border-border" />
                        <button
                          onClick={() => {
                            if (onImageChange) onImageChange(null);
                            setTimeout(() => textareaRef.current?.focus(), 50);
                          }}
                          onMouseDown={(e) => e.preventDefault()}
                          className="absolute -top-1.5 -right-1.5 bg-destructive text-white rounded-full p-0.5 shadow-md"
                        >
                          <XIcon className="size-3" />
                        </button>
                      </div>
                    </div>
                  )}
                  <Textarea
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
                  />
                </div>
              </div>`;

const replacementBlock = `              {/* Active Center Panel (Conditional Flat Layout to prevent DOM bloat) */}
              {isRecording ? (
                <div className="flex-1 flex items-center px-1 animate-in fade-in duration-150">
                  {/* Cancel Recording (Trash) */}
                  <button
                    type="button"
                    onClick={cancelRecording}
                    onMouseDown={(e) => e.preventDefault()}
                    className="p-1 hover:bg-destructive/10 text-destructive rounded-full mr-2 transition-colors shrink-0"
                    title="Cancel recording"
                  >
                    <Trash2 className="size-4.5" />
                  </button>

                  {/* Recording pulse and info */}
                  <span className="inline-block size-2 rounded-full bg-red-500 animate-pulse mr-2 shrink-0" />
                  <span className="text-xs font-semibold text-red-500 uppercase tracking-wider mr-2 shrink-0 animate-pulse">Rec</span>
                  <span className="text-[13px] text-muted-foreground flex-1 truncate">Recording voice note…</span>
                  <span className="text-sm tabular-nums text-red-500 font-bold mr-2 shrink-0">
                    {\`\${Math.floor(recordingMs / 60000)}:\${String(Math.floor((recordingMs % 60000) / 1000)).padStart(2, "0")}\`}
                  </span>
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-w-0">
                  {imageUrl && (
                    <div className="px-2 pt-2 pb-1 relative">
                      <div className="relative inline-block">
                        <img src={imageUrl} alt="upload preview" className="h-14 rounded-md border border-border" />
                        <button
                          onClick={() => {
                            if (onImageChange) onImageChange(null);
                            setTimeout(() => textareaRef.current?.focus(), 50);
                          }}
                          onMouseDown={(e) => e.preventDefault()}
                          className="absolute -top-1.5 -right-1.5 bg-destructive text-white rounded-full p-0.5 shadow-md"
                        >
                          <XIcon className="size-3" />
                        </button>
                      </div>
                    </div>
                  )}
                  <Textarea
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
                  />
                </div>
              )}`;

if (content.includes(targetBlock)) {
  content = content.replace(targetBlock, replacementBlock);
  console.log("Input capsule layout flattened!");
} else {
  console.error("Target block not matched!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-conversation-view.tsx input debloat complete!");
