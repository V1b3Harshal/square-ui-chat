const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Remove suggestions list calculation
const targetSuggestions = `  const suggestions = singleEmojiInput
    ? stickerSets.flatMap(set => set.stickers).filter(st => st.emoji.includes(singleEmojiInput))
    : [];`;

const replacementSuggestions = `  const suggestions: any[] = [];`;

if (content.includes(targetSuggestions)) {
  content = content.replace(targetSuggestions, replacementSuggestions);
  console.log("Suggestions calculation removed!");
} else {
  console.error("Target suggestions calculation not found!");
}

// 2. Remove Suggested stickers suggestion row
const targetStickerRow = `          {/* Suggested stickers suggestion row */}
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
          )}`;

if (content.includes(targetStickerRow)) {
  content = content.replace(targetStickerRow, '');
  console.log("Suggested stickers row removed!");
} else {
  console.error("Target suggested stickers row not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Stickers leftovers cleaned!");
