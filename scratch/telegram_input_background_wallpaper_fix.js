const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Apply wallpaper wrapper at the start
const targetStart = `      {/* ── Messages area (bottom-anchored like WhatsApp with static background) ── */}
      <div className="flex-1 relative overflow-hidden bg-[#e5ddd5] dark:bg-background">
        {/* Fixed Stationary Background Wallpaper */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06] invert bg-repeat mix-blend-multiply dark:mix-blend-screen dark:opacity-[0.06] dark:invert-0 z-0"
          style={{
            backgroundImage: "url('/bg-chat-tile-dark.png?v=3')",
            backgroundSize: "840px",
          }}
        />

        {/* Absolute Scrollable Container */}
        <div
          ref={scrollRef}
          onClick={() => {
            setShowStickerMenu(false);
            textareaRef.current?.blur();
          }}
          className="absolute inset-0 overflow-y-auto z-10 bg-transparent"
        >`;

const replacementStart = `      {/* ── Chat Content Wrapper (wallpaper spans behind messages and input pill) ── */}
      <div className="flex-1 flex flex-col relative overflow-hidden bg-[#e5ddd5] dark:bg-background">
        {/* Fixed Stationary Background Wallpaper */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06] invert bg-repeat mix-blend-multiply dark:mix-blend-screen dark:opacity-[0.06] dark:invert-0 z-0"
          style={{
            backgroundImage: "url('/bg-chat-tile-dark.png?v=3')",
            backgroundSize: "840px",
          }}
        />

        {/* Scrollable Messages viewport container */}
        <div className="flex-grow flex-1 relative overflow-hidden bg-transparent">
          {/* Absolute Scrollable Container */}
          <div
            ref={scrollRef}
            onClick={() => {
              setShowStickerMenu(false);
              textareaRef.current?.blur();
            }}
            className="absolute inset-0 overflow-y-auto z-10 bg-transparent"
          >`;

if (content.includes(targetStart)) {
  content = content.replace(targetStart, replacementStart);
  console.log("Wallpaper opening wrapper applied!");
} else {
  console.error("Target opening block not found!");
}

// 2. Adjust closing tags of the scroll container
const targetScrollClose = `                return elements;
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* ── Input area (Single Floating Pill Card, no redundant nested wrappers) ── */}
      {isBlocked ? (`;

const replacementScrollClose = `                return elements;
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* ── Input area (Single Floating Pill Card, no redundant nested wrappers) ── */}
      {isBlocked ? (`;

// The scroll viewport container div is closed correctly on line 1339.
// Now, let's fix the ending of the input block.
const targetEnd = `            {/* Integrated Send/Mic Button (Inside the bottom row of the pill!) */}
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
      )} text`;

const replacementEnd = `            {/* Integrated Send/Mic Button (Inside the bottom row of the pill!) */}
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
      )}
      </div>`;

if (content.includes(targetEnd)) {
  content = content.replace(targetEnd, replacementEnd);
  console.log("End block of input pill fixed!");
} else {
  console.error("Target end block not matched!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Wallpaper mapping complete!");
