const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Target the entire sticker/emoji picker component block
const targetPickerBlock = `            {/* ── Unified Emoji & Sticker Picker Menu (Desktop: Upward Popover, Mobile: Bottom Sliding Deck) ── */}
      <div className={cn(
        "w-full border-t border-sidebar-border bg-sidebar p-3 shrink-0 flex flex-col transition-all duration-300 ease-in-out z-40 relative md:absolute md:bottom-20 md:right-6 md:w-[350px] md:h-[350px] md:rounded-2xl md:border md:border-sidebar-border/80 md:shadow-2xl md:bg-sidebar/95 md:backdrop-blur-md md:border-t-0",
        showStickerMenu 
          ? "h-[300px] opacity-100 visible" 
          : "h-0 p-0 opacity-0 invisible overflow-hidden border-t-0 md:h-[350px] md:opacity-0 md:invisible"
      )}>
          {/* Main Tab Switcher as a small, high-end floating pill */}
          <div className="flex justify-center mb-3 shrink-0">
            <div className="inline-flex items-center gap-1 bg-muted/65 p-1 rounded-full border border-border/40">
              <button
                type="button"
                onClick={() => setPickerTab("emojis")}
                className={cn(
                  "px-4 py-1 rounded-full text-xs font-bold transition-all",
                  pickerTab === "emojis"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Emojis
              </button>
              {onSendSticker && (
                <button
                  type="button"
                  onClick={() => setPickerTab("stickers")}
                  className={cn(
                    "px-4 py-1 rounded-full text-xs font-bold transition-all",
                    pickerTab === "stickers"
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Stickers
                </button>
              )}
            </div>
          </div>

          {pickerTab === "emojis" ? (
            /* Emoji Picker Grid with optimized spaces */
            <div className="flex-1 overflow-y-auto grid grid-cols-8 gap-2 no-scrollbar justify-items-center py-1.5 px-0.5">
              {UNIQUE_EMOJIS.map((emo) => (
                <button
                  key={emo}
                  type="button"
                  onClick={() => {
                    onMessageChange(message + emo);
                    textareaRef.current?.focus();
                  }}
                  className="text-2xl hover:scale-125 active:scale-95 transition-transform select-none leading-none flex items-center justify-center p-1 rounded hover:bg-accent"
                >
                  {emo}
                </button>
              ))}
            </div>
          ) : (
            /* Sticker Picker Grid */
            <div className="flex-1 flex flex-col min-h-0">
              {/* Sticker Sets Header (Space-saving categorization using first sticker of pack!) */}
              <div className="flex gap-2 overflow-x-auto pb-2 mb-2 border-b border-sidebar-border/60 no-scrollbar shrink-0">
                {memoizedStickerSets.map((set: StickerSet, idx: number) => {
                  if (set.name === "favorites") {
                    return (
                      <button
                        key={set.name}
                        type="button"
                        onClick={() => {
                          if (navigator.vibrate) navigator.vibrate(12);
                          setActiveSetIndex(idx);
                        }}
                        className={cn(
                          "size-8 rounded-full flex items-center justify-center shrink-0 border transition-all text-xs",
                          activeSetIndex === idx
                            ? "border-amber-500 bg-amber-500/10 text-amber-600 scale-110"
                            : "border-border/60 bg-transparent hover:bg-muted text-muted-foreground"
                        )}
                        title="Recent Stickers"
                      >
                        <Star className={cn("size-4", activeSetIndex === idx ? "text-amber-500 fill-amber-500" : "text-muted-foreground")} />
                      </button>
                    );
                  }

                  const firstSticker = set.stickers[0];
                  if (!firstSticker) return null;

                  return (
                    <button
                      key={set.name}
                      type="button"
                      onClick={() => setActiveSetIndex(idx)}
                      className={cn(
                        "size-8 rounded-full overflow-hidden shrink-0 border p-0.5 transition-all flex items-center justify-center bg-transparent",
                        activeSetIndex === idx
                          ? "border-primary scale-110 bg-primary/5"
                          : "border-border/40 hover:bg-muted"
                      )}
                      title={set.title}
                    >
                      <img 
                        src={firstSticker.imageUrl} 
                        alt={set.title} 
                        className="w-full h-full object-contain pointer-events-none" 
                      />
                    </button>
                  );
                })}
              </div>
              
              {/* Grid of stickers with optimized visual spacing */}
              <div className="flex-1 overflow-y-auto pt-1 grid grid-cols-4 gap-2 no-scrollbar justify-items-center">
                {loadingStickers ? (
                  <div className="col-span-4 flex flex-col items-center justify-center h-full py-8">
                    <Loader2 className="size-5 text-primary/70 animate-spin" />
                  </div>
                ) : memoizedStickerSets[activeSetIndex]?.stickers.length > 0 ? (
                  memoizedStickerSets[activeSetIndex].stickers.map((st: Sticker) => (
                    <button
                      key={st.file_id}
                      type="button"
                      onClick={() => {
                        if (onSendSticker) {
                          onSendSticker(st.file_id, st.rawUrl, replyingTo || undefined);
                        }
                        trackRecentSticker(st.file_id, st.rawUrl, st.imageUrl, st.is_video);
                        setReplyingTo(null);
                      }}
                      className="size-16 p-1 hover:bg-accent rounded-lg transition-colors flex items-center justify-center select-none"
                    >
                      {st.is_video ? (
                        <video src={st.imageUrl} autoPlay loop muted playsInline className="w-full h-full object-contain pointer-events-none" />
                      ) : (
                        <img src={st.imageUrl} alt="sticker" className="w-full h-full object-contain pointer-events-none" />
                      )}
                    </button>
                  ))
                ) : (
                  <div className="col-span-4 flex flex-col items-center justify-center h-full text-xs text-muted-foreground py-8 text-center px-4">
                    <span>No stickers found.</span>
                    <span className="text-[11px] mt-1 opacity-70">Register pack via Telegram using:</span>
                    <code className="bg-muted px-1.5 py-0.5 mt-1 rounded text-[10px]">/addss &lt;pack_name&gt;</code>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>`;

const replacementPickerBlock = `            {/* ── Unified Emoji Picker Menu ── */}
      <div className={cn(
        "w-full border-t border-sidebar-border bg-sidebar p-3 shrink-0 flex flex-col transition-all duration-300 ease-in-out z-40 relative md:absolute md:bottom-20 md:right-6 md:w-[350px] md:h-[350px] md:rounded-2xl md:border md:border-sidebar-border/80 md:shadow-2xl md:bg-sidebar/95 md:backdrop-blur-md md:border-t-0",
        showStickerMenu 
          ? "h-[300px] opacity-100 visible" 
          : "h-0 p-0 opacity-0 invisible overflow-hidden border-t-0 md:h-[350px] md:opacity-0 md:invisible"
      )}>
        {/* Header */}
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-black/[0.03] dark:border-zinc-800/50 shrink-0">
          <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">Emojis</span>
        </div>

        {/* Emoji Picker Grid */}
        <div className="flex-1 overflow-y-auto grid grid-cols-8 gap-2 no-scrollbar justify-items-center py-1.5 px-0.5">
          {UNIQUE_EMOJIS.map((emo) => (
            <button
              key={emo}
              type="button"
              onClick={() => {
                onMessageChange(message + emo);
                textareaRef.current?.focus();
              }}
              className="text-2xl hover:scale-125 active:scale-95 transition-transform select-none leading-none flex items-center justify-center p-1 rounded hover:bg-accent"
            >
              {emo}
            </button>
          ))}
        </div>
      </div>`;

if (content.includes(targetPickerBlock)) {
  content = content.replace(targetPickerBlock, replacementPickerBlock);
  console.log("Sticker tabs removed and Emoji menu simplified successfully!");
} else {
  console.error("Target sticker/emoji picker block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Sticker-to-Emoji simplification done!");
