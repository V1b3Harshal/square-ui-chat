const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let content = fs.readFileSync(viewPath, 'utf8').replace(/\r\n/g, '\n');

const targetBanners = `      {/* ── Banners Container ── */}
      <div className="flex flex-col gap-1.5 px-2 z-20 shrink-0">`;

const replacementBanners = `      {/* ── Banners Container ── */}
      <div className="flex flex-col gap-1.5 px-2 z-20 shrink-0">
        {/* Pinned Message Banner */}
        {pinnedMessageId && (
          (() => {
            const pinnedMsg = messages.find((m) => m.id === pinnedMessageId);
            if (!pinnedMsg) return null;
            return (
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
            );
          })()
        )}`;

if (content.includes(targetBanners)) {
  content = content.replace(targetBanners, replacementBanners);
  fs.writeFileSync(viewPath, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("Pinned Message Banner UI successfully added to chat-conversation-view.tsx!");
} else {
  console.error("Target Banners Container not found!");
}
