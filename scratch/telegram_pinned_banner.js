const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Redesign pinned message banner block
const targetPinnedBlock = `            return (
              <div
                onClick={() => handleScrollToMessage(pinnedMessageId)}
                className="mt-1.5 mx-0 md:mx-2 px-3.5 py-2 rounded-xl border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md flex items-center justify-between text-xs cursor-pointer select-none animate-in slide-in-from-top-2 duration-200 shadow-md group shrink-0"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="size-6 flex items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                    <Pin className="size-3 text-primary rotate-45" />
                  </div>
                  <div className="min-w-0 text-left">
                    <p className="text-[10px] font-bold text-primary leading-tight">Pinned Message</p>
                    <p className="text-[10px] text-muted-foreground truncate leading-normal mt-0.5 max-w-[200px] sm:max-w-[400px]">
                      {pinnedMsg.content || (pinnedMsg.imageUrl ? "🖼 Photo" : "📎 Attachment")}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleUnpinMessage}
                  className="p-1 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-all shrink-0 ml-2"
                  title="Unpin message"
                >
                  <XIcon className="size-3.5" />
                </button>
              </div>
            );`;

const replacementPinnedBlock = `            return (
              <div
                onClick={() => handleScrollToMessage(pinnedMessageId)}
                className="mx-0 px-4 py-1.5 border-b border-border/20 bg-background/65 dark:bg-zinc-950/65 backdrop-blur-md flex items-center justify-between text-xs cursor-pointer select-none animate-in slide-in-from-top-2 duration-200 shrink-0 w-full"
              >
                <div className="flex items-center min-w-0 flex-1">
                  <div className="border-l-[2.5px] border-l-[#2481cc] dark:border-l-[#2b5278] pl-2.5 min-w-0 text-left flex-1 py-0.5">
                    <p className="text-[10px] font-bold text-[#2481cc] dark:text-sky-400 leading-tight uppercase tracking-wide">Pinned Message</p>
                    <p className="text-[11px] text-muted-foreground truncate leading-normal mt-0.5 max-w-[250px] sm:max-w-[500px]">
                      {pinnedMsg.content || (pinnedMsg.imageUrl ? "🖼 Photo" : (pinnedMsg.audioUrl ? "🎵 Voice Note" : "📎 Attachment"))}
                    </p>
                  </div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); handleUnpinMessage(e); }}
                  className="p-1 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-all shrink-0 ml-2"
                  title="Unpin message"
                >
                  <XIcon className="size-3.5" />
                </button>
              </div>
            );`;

if (content.includes(targetPinnedBlock)) {
  content = content.replace(targetPinnedBlock, replacementPinnedBlock);
  console.log("Pinned message banner overhauled!");
} else {
  console.error("Target pinned message banner block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-conversation-view.tsx pinned banner update complete!");
