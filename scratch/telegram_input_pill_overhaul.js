const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Target the entire input block from the reply preview bar down to the end of the capsule div
const targetBlock = `          {/* Reply preview bar */}
          {replyingTo && (
            <div className="flex items-center gap-2 mb-2 px-3 py-2 bg-muted/60 rounded-xl border-l-2 border-primary">
              <div className="flex-1 min-w-0">
                <span className="text-xs font-semibold text-primary">
                  {replyingTo.senderName || (replyingTo.sender === "user" ? "You" : "Hprime AI")}
                </span>
                <p className="text-xs text-muted-foreground line-clamp-1">
                  {replyingTo.content}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setReplyingTo(null);
                  setTimeout(() => textareaRef.current?.focus(), 50);
                }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setReplyingTo(null);
                  setTimeout(() => textareaRef.current?.focus(), 50);
                }}
                className="p-1 rounded-full hover:bg-accent shrink-0"
                title="Cancel reply"
              >
                <XIcon className="size-3.5 text-muted-foreground" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2 w-full">
            {/* Unified Input Capsule */}
            <div className="flex-1 rounded-[24px] shadow-[0_1px_3px_rgba(0,0,0,0.12)] border border-black/[0.06] dark:border-zinc-800 bg-white dark:bg-[#182533] flex items-center px-1.5 py-1 min-h-[44px] relative">`;

const replacementBlock = `          <div className="flex items-end gap-2 w-full">
            {/* Unified Input Capsule (Telegram-style single card) */}
            <div className="flex-1 rounded-[24px] shadow-[0_1.5px_3.5px_rgba(0,0,0,0.08)] border border-black/[0.05] dark:border-zinc-800 bg-white dark:bg-[#182533] flex flex-col p-1 min-h-[44px] relative transition-all duration-200">
              
              {/* Nested Reply Preview (inside the capsule at the top) */}
              {replyingTo && (
                <div className="flex items-center gap-2 mx-2 mt-1 mb-1.5 px-2.5 py-1.5 bg-black/[0.02] dark:bg-white/[0.02] rounded-t-[18px] border-l-[3px] border-[#2481cc] dark:border-[#2b5278] select-none animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="flex-1 min-w-0">
                    <span className="text-[11.5px] font-bold text-[#2481cc] dark:text-[#5288c1] block">
                      {replyingTo.senderName || (replyingTo.sender === "user" ? "You" : "Hprime")}
                    </span>
                    <p className="text-[12px] text-muted-foreground line-clamp-1 mt-0.5 truncate">
                      {replyingTo.content.replace(/\\n/g, " ")}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setReplyingTo(null);
                      setTimeout(() => textareaRef.current?.focus(), 50);
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setReplyingTo(null);
                      setTimeout(() => textareaRef.current?.focus(), 50);
                    }}
                    className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-full shrink-0"
                    title="Cancel reply"
                  >
                    <XIcon className="size-3.5 text-muted-foreground" />
                  </button>
                </div>
              )}

              {/* Bottom Horizontal Row controls */}
              <div className="flex items-center w-full min-h-[36px]">`;

if (content.includes(targetBlock)) {
  content = content.replace(targetBlock, replacementBlock);
  console.log("Input capsule wrapper structure updated!");
} else {
  console.error("Target input capsule wrapper block not found!");
}

// 2. Wrap the end of the bottom horizontal row correctly (before the Send button)
const targetBottomWrap = `              {/* Attachment Button (Paperclip) */}
              {!isRecording && (
                <div className="shrink-0 relative flex items-center pr-1">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    ref={fileInputRef}
                    onChange={(e) => { setShowAttachMenu(false); handleFileChange(e); }}
                  />
                  {showAttachMenu && (
                    <div className="absolute bottom-14 right-0 bg-card border border-border rounded-2xl shadow-xl p-1.5 flex flex-col gap-0.5 z-50 min-w-[130px]">
                      <button
                        onClick={handleCameraCapture}
                        onMouseDown={(e) => e.preventDefault()}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent text-sm text-left transition-colors w-full"
                      >
                        <span className="text-base">📷</span>
                        <span>Camera</span>
                      </button>
                      <button
                        onClick={() => { setShowAttachMenu(false); fileInputRef.current?.click(); }}
                        onMouseDown={(e) => e.preventDefault()}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent text-sm text-left transition-colors w-full"
                      >
                        <span className="text-base">🖼️</span>
                        <span>Gallery</span>
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={isSpamLocked}
                    onClick={() => {
                      setShowAttachMenu(p => !p);
                      setShowStickerMenu(false);
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                    className={cn(
                      "p-2 hover:bg-muted/80 rounded-full text-muted-foreground transition-colors",
                      showAttachMenu && "text-primary bg-primary/10"
                    )}
                    title="Attach file"
                  >
                    <PaperclipIcon className="size-5" />
                  </button>
                </div>
              )}
            </div>`;

const replacementBottomWrap = `              {/* Attachment Button (Paperclip) */}
              {!isRecording && (
                <div className="shrink-0 relative flex items-center pr-1">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    ref={fileInputRef}
                    onChange={(e) => { setShowAttachMenu(false); handleFileChange(e); }}
                  />
                  {showAttachMenu && (
                    <div className="absolute bottom-14 right-0 bg-card border border-border rounded-2xl shadow-xl p-1.5 flex flex-col gap-0.5 z-50 min-w-[130px]">
                      <button
                        onClick={handleCameraCapture}
                        onMouseDown={(e) => e.preventDefault()}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent text-sm text-left transition-colors w-full"
                      >
                        <span className="text-base">📷</span>
                        <span>Camera</span>
                      </button>
                      <button
                        onClick={() => { setShowAttachMenu(false); fileInputRef.current?.click(); }}
                        onMouseDown={(e) => e.preventDefault()}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent text-sm text-left transition-colors w-full"
                      >
                        <span className="text-base">🖼️</span>
                        <span>Gallery</span>
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={isSpamLocked}
                    onClick={() => {
                      setShowAttachMenu(p => !p);
                      setShowStickerMenu(false);
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                    className={cn(
                      "p-2 hover:bg-muted/80 rounded-full text-muted-foreground transition-colors",
                      showAttachMenu && "text-primary bg-primary/10"
                    )}
                    title="Attach file"
                  >
                    <PaperclipIcon className="size-5" />
                  </button>
                </div>
              )}
              </div>
            </div>`;

if (content.includes(targetBottomWrap)) {
  content = content.replace(targetBottomWrap, replacementBottomWrap);
  console.log("Bottom row wrap complete!");
} else {
  console.error("Target bottom wrap block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-conversation-view.tsx input capsule overhaul complete!");
