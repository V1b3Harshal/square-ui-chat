const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Replace the starting Messages area block with the shared wallpaper wrapper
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
        <div className="flex-1 relative overflow-hidden bg-transparent">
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
  console.log("Shared wallpaper wrapper start applied!");
} else {
  console.error("Target start block of Messages area not found!");
}

// 2. Close the scrollable container wrapper and keep input area inside the main wallpaper wrapper
const targetClose = `                return elements;
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* ── Input area (Single Floating Pill Card, no redundant nested wrappers) ── */}
      {isBlocked ? (`;

const replacementClose = `                return elements;
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* ── Input area (Single Floating Pill Card, no redundant nested wrappers) ── */}
      {isBlocked ? (`;

// Wait, the above replacement close is identical. We need to change the closing tags structure at the bottom of the input area instead!
// Let's locate the bottom closing block.
// Currently the input area finishes with:
//           )}
//         </div>
// Which closes the `isBlockedByRecipient` condition and then the outer div.
// We want to add one more closing `</div>` to close the `flex-1 flex flex-col relative overflow-hidden` wrapper container!
const targetBottomClose = `            {/* Integrated Send/Mic Button (Inside the bottom row of the pill!) */}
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
      </div>`; // Wait, checking if the current file has a closing div or not. Let's see the current file's ending of input area.

// Let's read the exact trailing lines of input area in the file to make sure we replace properly.
// Let's print lines 1625 to 1655 of components/chat/chat-conversation-view.tsx.
