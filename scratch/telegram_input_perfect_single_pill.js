const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Find the start of the input area section
const targetStart = `      {/* ── Input area ── */}
      <div className="w-full max-w-[640px] mx-auto px-3 md:px-6 py-3 bg-transparent z-20 shrink-0 relative">
        {isBlocked ? (
          <div className="rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200">
            <span>🚫 You have blocked this contact.</span>
            <button 
              onClick={handleToggleBlock}
              className="text-primary hover:underline font-bold transition-all ml-1"
            >
              Unblock
            </button>
          </div>
        ) : isBlockedByRecipient ? (
          <div className="rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200">
            <span>🚫 Sending disabled. You cannot message this user.</span>
          </div>
        ) : (
          <>

          {/* Suggested stickers suggestion row */}
          {suggestions.length > 0 && onSendSticker && (
            <div className="absolute bottom-16 left-0 right-0 bg-card border border-border rounded-2xl shadow-xl p-2.5 z-50 flex flex-col gap-1.5 animate-in fade-in slide-in-from-bottom-2 duration-150">
              <span className="text-[10px] font-bold text-muted-foreground/80 px-1 uppercase tracking-wider">Suggested Stickers</span>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {suggestions.map((st) => (
                  <button
                    key={st.file_id}
                    onClick={() => {
                      onSendSticker(st.file_id, st.rawUrl, replyingTo || undefined);
                      trackRecentSticker(st.file_id, st.rawUrl, st.imageUrl, st.is_video);
                      setReplyingTo(null);
                      onMessageChange("");
                      setTimeout(() => textareaRef.current?.focus(), 50);
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                    className="size-14 shrink-0 p-1 hover:bg-accent rounded-xl transition-all hover:scale-105 active:scale-95 flex items-center justify-center select-none"
                  >
                    {st.is_video ? (
                      <video src={st.imageUrl} autoPlay loop muted playsInline className="w-full h-full object-contain pointer-events-none" />
                    ) : (
                      <img src={st.imageUrl} alt="suggested sticker" className="w-full h-full object-contain pointer-events-none" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-end gap-2 w-full">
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

const replacementStart = `      {/* ── Input area (Single Floating Pill Card, no redundant nested wrappers) ── */}
      {isBlocked ? (
        <div className="mx-auto my-3 w-[calc(100%-24px)] max-w-[640px] rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200">
          <span>🚫 You have blocked this contact.</span>
          <button 
            onClick={handleToggleBlock}
            className="text-primary hover:underline font-bold transition-all ml-1"
          >
            Unblock
          </button>
        </div>
      ) : isBlockedByRecipient ? (
        <div className="mx-auto my-3 w-[calc(100%-24px)] max-w-[640px] rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200">
          <span>🚫 Sending disabled. You cannot message this user.</span>
        </div>
      ) : (
        <div className="mx-auto my-3 w-[calc(100%-24px)] max-w-[640px] rounded-[24px] shadow-[0_1.5px_3.5px_rgba(0,0,0,0.08)] border border-black/[0.05] dark:border-zinc-800 bg-white dark:bg-[#182533] flex flex-col p-1 relative z-20 shrink-0 transition-all duration-200">
          
          {/* Suggested stickers suggestion row */}
          {suggestions.length > 0 && onSendSticker && (
            <div className="absolute bottom-full left-0 right-0 mb-2 bg-card border border-border rounded-2xl shadow-xl p-2.5 z-50 flex flex-col gap-1.5 animate-in fade-in slide-in-from-bottom-2 duration-150">
              <span className="text-[10px] font-bold text-muted-foreground/80 px-1 uppercase tracking-wider">Suggested Stickers</span>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {suggestions.map((st) => (
                  <button
                    key={st.file_id}
                    onClick={() => {
                      onSendSticker(st.file_id, st.rawUrl, replyingTo || undefined);
                      trackRecentSticker(st.file_id, st.rawUrl, st.imageUrl, st.is_video);
                      setReplyingTo(null);
                      onMessageChange("");
                      setTimeout(() => textareaRef.current?.focus(), 50);
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                    className="size-14 shrink-0 p-1 hover:bg-accent rounded-xl transition-all hover:scale-105 active:scale-95 flex items-center justify-center select-none"
                  >
                    {st.is_video ? (
                      <video src={st.imageUrl} autoPlay loop muted playsInline className="w-full h-full object-contain pointer-events-none" />
                    ) : (
                      <img src={st.imageUrl} alt="suggested sticker" className="w-full h-full object-contain pointer-events-none" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Nested Reply Preview (inside the capsule at the top) */}
          {replyingTo && (
            <div className="flex items-center gap-2 mx-1 mt-0.5 mb-1.5 px-2.5 py-1.5 bg-black/[0.02] dark:bg-white/[0.02] rounded-t-[18px] border-l-[3px] border-[#2481cc] dark:border-[#2b5278] select-none animate-in fade-in slide-in-from-top-1 duration-150">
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

if (content.includes(targetStart)) {
  content = content.replace(targetStart, replacementStart);
  console.log("Start block of input pill restructured!");
} else {
  console.error("Target start block of input pill not found!");
}

// Find the end of the input area section
const targetEnd = `            {/* Attachment Button (Paperclip) */}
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
            </div>

            {/* Floating Action Button (Mic/Send) */}
            <div className="shrink-0">
                {message.trim() || imageUrl || !onVoiceSend ? (
                  <Button
                    size="icon"
                    onClick={handleSend}
                    onMouseDown={(e) => e.preventDefault()}
                    disabled={isSpamLocked || (!message.trim() && !imageUrl)}
                    className="size-11 rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.15)] bg-[#2481cc] hover:bg-[#2072b4] dark:bg-[#2b5278] dark:hover:bg-[#244263] text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-50 flex items-center justify-center shrink-0 border-0"
                    title="Send message"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={isRecording ? stopRecording : startRecording}
                    onMouseDown={(e) => e.preventDefault()}
                    disabled={isSpamLocked}
                    className={cn(
                      "size-11 rounded-full shadow-md transition-all flex items-center justify-center shrink-0",
                      isRecording
                        ? "border-red-400/60 bg-red-50 dark:bg-red-950/40 text-red-500 hover:bg-red-100"
                        : "border border-border/40 bg-background/55 dark:bg-[#1e2d3b]/60 backdrop-blur-md text-muted-foreground hover:bg-accent"
                    )}
                    title={isRecording ? "Stop recording" : "Record voice"}
                  >
                    {isRecording
                      ? <StopCircleIcon className="size-5 text-red-500 animate-pulse" />
                      : <MicIcon className="size-5 text-muted-foreground" />}
                  </Button>
                )}
              </div>
            </div>
            </>
          )}
        </div>`;

const replacementEnd = `            {/* Attachment Button (Paperclip) */}
            {!isRecording && (
              <div className="shrink-0 relative flex items-center pr-0.5">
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

            {/* Integrated Send/Mic Button (Inside the bottom row of the pill!) */}
            <div className="shrink-0 pl-1 pr-1.5 flex items-center">
              {message.trim() || imageUrl || !onVoiceSend ? (
                <Button
                  size="icon"
                  onClick={handleSend}
                  onMouseDown={(e) => e.preventDefault()}
                  disabled={isSpamLocked || (!message.trim() && !imageUrl)}
                  className="size-8.5 rounded-full bg-[#2481cc] hover:bg-[#2072b4] dark:bg-[#2b5278] dark:hover:bg-[#244263] text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-50 flex items-center justify-center border-0"
                  title="Send message"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={isRecording ? stopRecording : startRecording}
                  onMouseDown={(e) => e.preventDefault()}
                  disabled={isSpamLocked}
                  className={cn(
                    "size-8.5 rounded-full transition-all flex items-center justify-center",
                    isRecording
                      ? "bg-red-500 text-white hover:bg-red-600 animate-pulse"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                  title={isRecording ? "Stop recording" : "Record voice"}
                >
                  {isRecording
                    ? <StopCircleIcon className="size-4.5" />
                    : <MicIcon className="size-4.5 text-muted-foreground" />}
                </Button>
              )}
            </div>

          </div>
        </div>
      )} text`; // Wait, checking if text tag exists. The original was ending with )}

if (content.includes(targetEnd)) {
  content = content.replace(targetEnd, replacementEnd.replace(" text", ""));
  console.log("End block of input pill restructured!");
} else {
  // Let's retry without the final text tag to match
  const targetEndClean = targetEnd.replace(" text", "");
  if (content.includes(targetEndClean)) {
    content = content.replace(targetEndClean, replacementEnd.replace(" text", ""));
    console.log("End block of input pill restructured (clean match)!");
  } else {
    console.error("Target end block of input pill not found!");
  }
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram perfect single pill overhaul complete!");
